import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { EmptyState } from "./empty-state";

describe("<EmptyState />", () => {
  it("renders the title and description", () => {
    render(<EmptyState title="No profiles" description="Add one to get started." />);
    expect(screen.getByRole("status")).toHaveTextContent("No profiles");
    expect(screen.getByText("Add one to get started.")).toBeInTheDocument();
  });
});
