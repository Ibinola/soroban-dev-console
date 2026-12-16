import type { ReactNode } from "react";

/** #1574: shared empty state for settings lists. */
export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div
      role="status"
      className="rounded-md border border-dashed px-4 py-10 text-center text-sm text-muted-foreground"
    >
      <p className="font-medium text-foreground">{title}</p>
      {description && <p className="mt-1">{description}</p>}
      {action && <div className="mt-3">{action}</div>}
    </div>
  );
}
