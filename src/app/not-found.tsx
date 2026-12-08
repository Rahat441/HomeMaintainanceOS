import { SearchX } from "lucide-react";
import Link from "next/link";

import { buttonStyles, EmptyState } from "@/components/ui";

export default function NotFound() {
  return (
    <EmptyState
      icon={SearchX}
      title="Not found"
      description="That page or record doesn't exist, or it has been removed."
      action={<Link href="/" className={buttonStyles.secondary}>Back to dashboard</Link>}
    />
  );
}
