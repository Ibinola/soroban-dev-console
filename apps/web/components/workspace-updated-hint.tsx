/** #1584: short "last updated" text, with a badge on the most recently updated workspace. */
export function formatUpdatedAgo(updatedAt: number, now: number = Date.now()): string {
  const minutes = Math.max(0, Math.floor((now - updatedAt) / 60_000));
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.floor(hours / 24)}d ago`;
}

export function mostRecentlyUpdatedId(
  workspaces: { id: string; updatedAt?: number }[],
): string | null {
  let best: { id: string; updatedAt: number } | null = null;
  for (const { id, updatedAt } of workspaces) {
    if (updatedAt && (!best || updatedAt > best.updatedAt)) best = { id, updatedAt };
  }
  return best?.id ?? null;
}

export function WorkspaceUpdatedHint({
  updatedAt,
  isLatest,
}: {
  updatedAt?: number;
  isLatest: boolean;
}) {
  if (!updatedAt) return null;
  return (
    <span className="shrink-0 text-[10px] text-muted-foreground">
      {isLatest && <span className="mr-1 rounded border px-1">Latest</span>}
      {formatUpdatedAgo(updatedAt)}
    </span>
  );
}
