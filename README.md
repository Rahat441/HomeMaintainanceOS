# HomeOS

HomeOS is a local-first home management system for a single homeowner running on their machine. It organizes home equipment, maintenance schedules, components, repairs, and associated documents. The app is built with Next.js (App Router), TypeScript, Tailwind CSS, and Prisma talking to a local PostgreSQL database.

This README explains how to run the app, manage the database, regenerate Prisma artifacts after schema changes, and work with the sample data.

## Brief project summary (what it does right now)

- Tracks `House`, `Room`, `EquipmentCategory`, `Equipment`, `HouseComponent`, `MaintenanceTask`, `MaintenanceHistory`, `Repair`, `Document`, and `ServiceProvider`.
- Home page (`/`) is an Equipment Registry: list equipment, view and edit metadata, add maintenance tasks, and mark tasks complete.
- `House Components` page lets you add and manage property components (roof, pool, deck, etc.) with recurring maintenance.
- Server actions handle create/update flows from HTML forms using a singleton Prisma client at `src/lib/prisma.ts`.
- Maintenance completion runs inside a transaction to create `MaintenanceHistory` and update task/equipment/component dates atomically (`src/lib/maintenance.ts`).

## Prerequisites

- Node.js 20.9 or newer (Homebrew path example used below)
- PostgreSQL 16 running locally
- `npm` (or your package manager of choice)

On macOS with Homebrew the environment uses a Node 20 shim. Example prefix used in commands below:

```sh
PATH="/opt/homebrew/opt/node@20/bin:$PATH" <command>
```

## Start the app (development)

1. Ensure PostgreSQL is running:

```sh
brew services start postgresql@16
```

2. Install dependencies (first time only or when they change):

```sh
PATH="/opt/homebrew/opt/node@20/bin:$PATH" npm install
```

3. Copy the environment template and edit `.env` if needed:

```sh
cp .env.example .env
# edit .env to set DATABASE_URL if necessary
```

4. Run the dev server (binds to loopback by default):

```sh
PATH="/opt/homebrew/opt/node@20/bin:$PATH" npm run dev
```

5. Visit http://localhost:3000

## Database: common tasks and commands

All database commands should be run from the project root. If you use Homebrew Node 20 on macOS, prefix commands with the PATH variable shown above.

- Regenerate Prisma client (run after editing `prisma/schema.prisma`):

```sh
PATH="/opt/homebrew/opt/node@20/bin:$PATH" npm run db:generate
```

- Create and apply a new migration (interactive dev flow):

```sh
PATH="/opt/homebrew/opt/node@20/bin:$PATH" npm run db:migrate -- --name describe_change
```

- Open Prisma Studio (browser DB explorer):

```sh
PATH="/opt/homebrew/opt/node@20/bin:$PATH" npm run db:studio
```

- Run the repeatable seed script (idempotent upserts):

```sh
PATH="/opt/homebrew/opt/node@20/bin:$PATH" npm run db:seed
```

- Backup the database (pg_dump, adjust to your environment):

```sh
# make a compressed dump
pg_dump -Fc "$DATABASE_URL" -f ~/homeos-backup-$(date +%F).dump
```

## Editing the database

Preferred: use Prisma Studio for quick edits, adds, and deletes. Studio respects your schema and shows relations.

Alternative: psql for direct SQL (useful for batch fixes or backups).

Examples:

- Inspect maintenance tasks with missing house reference (SQL):

```sh
psql "$DATABASE_URL" -c "SELECT id, name, equipment_id, house_component_id FROM maintenance_tasks WHERE house_id IS NULL;"
```

- Assign those tasks to the sample house (replace the UUID if you use a different sample house):

```sh
psql "$DATABASE_URL" -c "UPDATE maintenance_tasks SET house_id = '00000000-0000-4000-8000-000000000001' WHERE house_id IS NULL;"
```

- Delete maintenance tasks with null house (dangerous; backup first):

```sh
psql "$DATABASE_URL" -c "DELETE FROM maintenance_tasks WHERE house_id IS NULL;"
```

## Working with sample data (seed)

The seed script in `prisma/seed.ts` uses `upsert` so it can be re-run without creating duplicate records.

- To (re)load sample data:

```sh
PATH="/opt/homebrew/opt/node@20/bin:$PATH" npm run db:seed
```

- The seed creates a sample house with id `00000000-0000-4000-8000-000000000001` and related rooms/equipment. You can reference this id when repairing or remapping sample rows.

## Adding records to the data models

There are three common ways to add new records:

1. Use the app UI forms (preferred for everyday use).
2. Use Prisma client code or seed scripts.
3. Run direct SQL against PostgreSQL.

### House
- UI: add a new house record from the app if there is a house management page.
- Prisma: create with `prisma.house.create({ data: { name: 'My House', city: 'City', state: 'State' } })`.
- SQL:

```sh
psql "$DATABASE_URL" -c "INSERT INTO houses (id, name, city, state, created_at, updated_at) VALUES (gen_random_uuid(), 'My House', 'City', 'State', now(), now());"
```

### Room
- Prisma: `prisma.room.create({ data: { houseId: houseId, name: 'Living Room' } })`.
- SQL:

```sh
psql "$DATABASE_URL" -c "INSERT INTO rooms (id, house_id, name, created_at, updated_at) VALUES (gen_random_uuid(), '<houseId>', 'Living Room', now(), now());"
```

### Equipment
- Prisma: `prisma.equipment.create({ data: { houseId: houseId, categoryId: categoryId, name: 'Furnace', condition: 'GOOD' } })`.
- SQL: ensure `house_id` and `category_id` exist before inserting.

### HouseComponent
- Prisma: `prisma.houseComponent.create({ data: { houseId: houseId, type: 'ROOF', name: 'Main roof' } })`.
- SQL: insert the component and optionally set `next_maintenance_at`.

### MaintenanceTask
- Prisma: `prisma.maintenanceTask.create({ data: { houseId: houseId, name: 'Replace filter', recurrenceDays: 90, nextDueAt: new Date('2026-10-01') } })`.
- SQL: insert with `next_due_at` and optional `equipment_id` / `house_component_id`.

### Repair
- Prisma: `prisma.repair.create({ data: { houseId: houseId, name: 'Roof repair', status: 'REPORTED' } })`.
- SQL: insert repair records with `house_id` and optional `service_provider_id`.

### Document
- Prisma: `prisma.document.create({ data: { houseId: houseId, name: 'Manual', type: 'MANUAL', url: 'https://...' } })`.
- SQL: insert documents with the right `house_id` and optional object references.

### ServiceProvider
- Prisma: `prisma.serviceProvider.create({ data: { name: 'Local Contractor', type: 'CONTRACTOR' } })`.
- SQL: insert a provider record into `service_providers`.

> Note: when inserting records directly via SQL, set `created_at` and `updated_at` to `now()` and use UUID values for primary keys.

## After schema edits: regenerate client and migrate

1. Edit `prisma/schema.prisma`.
2. Create/apply a migration locally:

```sh
PATH="/opt/homebrew/opt/node@20/bin:$PATH" npm run db:migrate -- --name describe_change
```

3. Regenerate the Prisma client:

```sh
PATH="/opt/homebrew/opt/node@20/bin:$PATH" npm run db:generate
```

4. (Optional) Re-run seed if you depend on sample data:

```sh
PATH="/opt/homebrew/opt/node@20/bin:$PATH" npm run db:seed
```

## Troubleshooting common issues

- Prisma Studio error about engine or unexpected nulls: check `prisma/schema.prisma` vs actual DB rows. If Studio complains about a non-nullable field and you have nulls, either fix the null rows (SQL) or make the field optional in the schema and create a migration.
- `npm` not found in sandbox/VS Code: run commands in your normal macOS terminal where Homebrew Node is on PATH, or prefix commands as shown above.
- TypeScript errors after schema changes: run `npm run db:generate` to refresh `@prisma/client` types.

## Prisma v7 (runtime adapter) and environment

- Prisma v7 separates CLI/Schema config and runtime adapters. CLI commands read `prisma.config.ts` (or `schema.prisma` in older flows), while the running `PrismaClient` must be constructed with a driver adapter such as `@prisma/adapter-pg` for PostgreSQL.

- Install the runtime adapter and dotenv locally (if not already installed):

```sh
PATH="/opt/homebrew/opt/node@20/bin:$PATH" npm install @prisma/adapter-pg dotenv
```

- In runtime code (examples in this repo):

```ts
import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';

const prisma = new PrismaClient({
	adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
});
```

- CLI commands (migrate/generate/studio) rely on `prisma.config.ts` which should load `DATABASE_URL` (the repo provides a `prisma.config.ts` that reads `.env`). Ensure your `.env` has `DATABASE_URL` set.

## Resetting the database from scratch (safe workflow)

If you want to completely remove the current database and start fresh (drop, recreate, migrate, seed), follow these steps locally. Back up first.

1. Backup your current DB:

```sh
pg_dump -Fc "$DATABASE_URL" -f ~/homeos-backup-$(date +%F).dump
```

2. Drop the database (example uses `psql`; adjust to your Postgres user/permissions):

```sh
psql -c "DROP DATABASE IF EXISTS homeos;"
psql -c "CREATE DATABASE homeos;"
```

3. Apply migrations and regenerate the client:

```sh
PATH="/opt/homebrew/opt/node@20/bin:$PATH" npm run db:migrate -- --name initial
PATH="/opt/homebrew/opt/node@20/bin:$PATH" npm run db:generate
```

4. Seed sample data:

```sh
PATH="/opt/homebrew/opt/node@20/bin:$PATH" npm run db:seed
```

5. Open Prisma Studio to inspect:

```sh
PATH="/opt/homebrew/opt/node@20/bin:$PATH" npm run db:studio
```

## Reset-and-seed helper script

This repo includes `scripts/reset-and-seed.ts` which performs a dry-run of row counts by default and will delete rows in a dependency-safe order when you pass `--yes`. Usage:

```sh
PATH="/opt/homebrew/opt/node@20/bin:$PATH" npm run db:reset-seed
PATH="/opt/homebrew/opt/node@20/bin:$PATH" npm run db:reset-seed -- --yes
```

Use caution: the `--yes` mode is destructive. Back up before running.

## Developer checklist before committing

1. Run typecheck and lint locally:

```sh
PATH="/opt/homebrew/opt/node@20/bin:$PATH" npm run typecheck
PATH="/opt/homebrew/opt/node@20/bin:$PATH" npm run lint
```

2. If you changed `prisma/schema.prisma`, create and commit the migration folder under `prisma/migrations/` (use `npm run db:migrate` locally.)
3. Regenerate the Prisma client and do not commit `node_modules` or `@prisma/client` files — they are generated artifacts.
4. Run the seed locally if needed and confirm the UI in the browser.

## What to commit

- Commit source changes only: `prisma/schema.prisma`, `prisma/seed.ts`, `src/**/*`, `prisma/migrations/*` (the migration folder produced by `prisma migrate`).
- Do NOT commit `node_modules/` or compiled/generated runtime artifacts.

## Where to go next (notes)

- Consider adding a small `scripts/db-fix-null-houseid.ts` script that runs a safe SQL fix or uses Prisma to remap null `houseId` values to a chosen house. Running fixes through Prisma gives you the type-safety benefit.
- Improve UI color consistency across `src/app/page.tsx` (some cards still use dark colors after the light theme refactor).
- Add a documented backup/restore section for recovery.

---

If you want, I can:
- prepare a migration file and the exact `prisma migrate` command to run locally; or
- add a helper script that remaps null `maintenance_tasks.house_id` rows to the sample house and run it using `tsx` (safe, with a dry-run mode).

Which would you prefer next?

