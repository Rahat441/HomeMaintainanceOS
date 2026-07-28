# HomeOS

HomeOS is a local-first home management system. It is being built for one homeowner on one computer and will eventually organize home equipment, maintenance, documents, repairs, bills, expenses, insurance, projects, and inventory in one place.

The initial release does not require accounts or cloud hosting. Your data lives in PostgreSQL on the computer running the app.

## Current status

The application foundation and first database slice are ready:

- Next.js, TypeScript, Tailwind CSS, and ESLint are configured.
- PostgreSQL 16 runs locally.
- Prisma manages the database schema and migrations.
- The first data models are in place: `House`, `Room`, `EquipmentCategory`, and `Equipment`.
- Seed data creates one sample house, two rooms, two categories, and two equipment records.
- The Equipment Registry is available at the app home page. It lists equipment and supports adding or editing records.
- The Maintenance Manager adds adjustable recurring schedules, completion history, and automatic next-due-date updates.

Not built yet: documents, contractors, repairs, bills, payments, expenses, inventory, insurance, reminders, dashboard, notifications, and AI assistant.

## Architecture

```text
Next.js UI (src/app)
        |
        v
Application/service layer (to be added as features need it)
        |
        v
Prisma client (src/lib/prisma.ts)
        |
        v
PostgreSQL 16 (local `homeos` database)
```

The application will keep business logic out of page components. For example, completing a maintenance task will later be handled by a service that records history, updates equipment dates, schedules a reminder, and recalculates the Home Health Score together.

## Project layout

```text
src/app/             Next.js routes, pages, and global styles
src/app/equipment/   Server-side equipment create and update actions
src/lib/prisma.ts    Shared Prisma database client
prisma/schema.prisma Database schema and relationships
prisma/migrations/   Immutable database migration history
prisma/seed.ts       Repeatable sample-data seed script
.env                 Local database connection (not committed)
.env.example         Connection template for another computer
```

## Database models

All current records use UUID primary keys, `created_at`, `updated_at`, and `deleted_at` for soft deletion.

| Model | Purpose | Key relationships |
| --- | --- | --- |
| `House` | The property being managed. | Has many rooms and equipment records. |
| `Room` | A physical place in a house, such as Kitchen or Basement. | Belongs to one house; may contain equipment. |
| `EquipmentCategory` | Shared classification, such as Heating & Cooling or Appliances. | Has many equipment records. |
| `Equipment` | A trackable home asset. | Belongs to a house and category; optionally belongs to a room. |
| `MaintenanceTask` | A recurring maintenance schedule for one equipment record. | Has a flexible recurrence in days and many completion-history entries. |
| `MaintenanceHistory` | A permanent record that maintenance was completed. | Belongs to one maintenance task and equipment record. |

`Equipment` already supports manufacturer/model/serial information, purchase and installation dates/cost, expected lifespan, warranty expiration, condition, maintenance dates, and notes.

Planned models will connect to this base: maintenance tasks and history, documents, contractors, repairs, bills and payments, expenses, insurance policies, inventory, projects, reminders, and notifications.

## Prerequisites

- Node.js 20.9 or newer
- PostgreSQL 16
- npm

On the current Mac, Node 20 and PostgreSQL 16 are installed through Homebrew. Because an older Node is also installed globally, prefix npm commands with the Node 20 path:

```sh
PATH="/opt/homebrew/opt/node@20/bin:$PATH" npm run dev
```

## Run HomeOS

1. Start PostgreSQL if it is not already running:

   ```sh
   brew services start postgresql@16
   ```

2. Install project packages (only needed after cloning or when dependencies change):

   ```sh
   PATH="/opt/homebrew/opt/node@20/bin:$PATH" npm install
   ```

3. Create `.env` from the example if it does not exist:

   ```sh
   cp .env.example .env
   ```

4. Start the development server. The project uses Turbopack and is restricted to your Mac's loopback address by default:

   ```sh
   PATH="/opt/homebrew/opt/node@20/bin:$PATH" npm run dev
   ```

5. Open [http://localhost:3000](http://localhost:3000).

## Database commands

Run these from the project root with the Node 20 prefix.

```sh
# Generate Prisma's TypeScript database client after schema changes
PATH="/opt/homebrew/opt/node@20/bin:$PATH" npm run db:generate

# Create and apply a new development migration after editing prisma/schema.prisma
PATH="/opt/homebrew/opt/node@20/bin:$PATH" npm run db:migrate -- --name describe_your_change

# Load the idempotent sample house data
PATH="/opt/homebrew/opt/node@20/bin:$PATH" npm run db:seed

# Open Prisma Studio, a local database browser
PATH="/opt/homebrew/opt/node@20/bin:$PATH" npm run db:studio
```

Do not edit files inside `prisma/migrations/` after they have been shared or applied. Change `prisma/schema.prisma`, then create a new migration.

## Equipment Registry

The homepage is the first HomeOS feature screen. It reads live records from the local database and lets you:

- view every non-deleted equipment record;
- see category, room, house, condition, and next maintenance date;
- add an appliance or home system; and
- edit its details, including lifecycle, warranty, and maintenance fields.

To add equipment, at least one house and equipment category must exist. The supplied seed data creates a sample set; use Prisma Studio to change or extend houses, rooms, and categories until their HomeOS interfaces are built.

## Maintenance Manager

Expand any equipment card to manage its maintenance schedule. You can add a task, set its recurrence in days, adjust its next due date, and include an estimated cost, duration, and instructions.

Selecting **Mark complete** is an event-driven workflow. In one database transaction, HomeOS:

1. creates an immutable `MaintenanceHistory` entry;
2. updates the task’s last-completed and next-due dates; and
3. updates the related equipment’s last- and next-maintenance dates.

For example, changing a filter schedule from 90 to 120 days is simply an edit to that task’s **Repeat every (days)** field. The next completion uses the new interval.

## Set up on another Mac

1. Install Node 20 and PostgreSQL 16:

   ```sh
   brew install node@20 postgresql@16
   brew services start postgresql@16
   ```

2. Create the local project database. The `CREATEDB` permission lets Prisma create temporary development shadow databases during migrations.

   ```sh
   /opt/homebrew/opt/postgresql@16/bin/createuser homeos
   /opt/homebrew/opt/postgresql@16/bin/createdb -O homeos homeos
   /opt/homebrew/opt/postgresql@16/bin/psql -d postgres -c 'ALTER ROLE homeos CREATEDB'
   ```

3. Copy or clone this repository, then run:

   ```sh
   cp .env.example .env
   PATH="/opt/homebrew/opt/node@20/bin:$PATH" npm install
   PATH="/opt/homebrew/opt/node@20/bin:$PATH" npm run db:generate
   PATH="/opt/homebrew/opt/node@20/bin:$PATH" npm run db:migrate
   PATH="/opt/homebrew/opt/node@20/bin:$PATH" npm run db:seed
   PATH="/opt/homebrew/opt/node@20/bin:$PATH" npm run dev
   ```

## Quality checks

```sh
PATH="/opt/homebrew/opt/node@20/bin:$PATH" npm run typecheck
PATH="/opt/homebrew/opt/node@20/bin:$PATH" npm run lint
PATH="/opt/homebrew/opt/node@20/bin:$PATH" npm run build
```

## Next development slice

Build document storage and linking. Documents will attach to equipment, maintenance, repairs, contractors, and insurance records.
