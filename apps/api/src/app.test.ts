import { describe, expect, it } from "vitest";

describe("api smoke", () => {
  it("workspace list placeholder returns empty array", async () => {
    const mod = await import("./modules/workspaces/workspaces.controller.js");
    const ctrl = new mod.WorkspacesController();
    expect(ctrl.listWorkspaces()).toEqual([]);
  });
});
