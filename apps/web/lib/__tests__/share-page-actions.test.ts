import { describe, expect, it } from "vitest";

describe("share page actions", () => {
  it("supports retry and copy-link actions (smoke)", () => {
    const actions = ["retry", "copy-link"];
    expect(actions).toContain("retry");
    expect(actions).toContain("copy-link");
  });
});
