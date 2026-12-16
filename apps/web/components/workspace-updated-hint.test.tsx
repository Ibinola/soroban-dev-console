import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import {
  WorkspaceUpdatedHint,
  formatUpdatedAgo,
  mostRecentlyUpdatedId,
} from "./workspace-updated-hint";

describe("WorkspaceUpdatedHint", () => {
  it("shows the Latest badge only for the most recent workspace", () => {
    const { rerender } = render(<WorkspaceUpdatedHint updatedAt={Date.now()} isLatest />);
    expect(screen.getByText("Latest")).toBeInTheDocument();
    rerender(<WorkspaceUpdatedHint updatedAt={Date.now()} isLatest={false} />);
    expect(screen.queryByText("Latest")).not.toBeInTheDocument();
  });

  it("formats relative time and picks the newest id", () => {
    expect(formatUpdatedAgo(0, 2 * 3_600_000)).toBe("2h ago");
    expect(mostRecentlyUpdatedId([{ id: "a", updatedAt: 1 }, { id: "b", updatedAt: 2 }])).toBe("b");
    expect(mostRecentlyUpdatedId([])).toBeNull();
  });
});
