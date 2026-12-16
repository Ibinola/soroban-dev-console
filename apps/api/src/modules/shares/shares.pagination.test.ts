import assert from "node:assert/strict";
import test from "node:test";
import { assertShareListBounds, SharesService } from "./shares.service.js";

function makeService() {
  const repository = { findMany: async () => [], count: async () => 0 };
  const workspaces = { findUnique: async () => ({ id: "ws-1", ownerKey: "owner" }) };
  return new (SharesService as any)(repository, workspaces, {}, {}, {}) as SharesService;
}

test("share list uses the documented defaults", async () => {
  const result = await makeService().listForWorkspace("ws-1", "owner");
  assert.equal(result.meta.page, 1);
  assert.equal(result.meta.pageSize, 20);
});

test("share list rejects a page size above the maximum", () => {
  assert.throws(() => assertShareListBounds({ take: 101 }), /take must not be greater than 100/);
  assert.throws(() => assertShareListBounds({ pageSize: 500 }), /pageSize/);
  assert.doesNotThrow(() => assertShareListBounds({ take: 100 }));
});
