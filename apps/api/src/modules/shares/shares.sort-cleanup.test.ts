import assert from "node:assert/strict";
import test from "node:test";
import { resolveShareSort, SharesService } from "./shares.service.js";

test("resolveShareSort keeps the default and supported values", () => {
  assert.deepEqual(resolveShareSort(), { createdAt: "desc" });
  assert.deepEqual(resolveShareSort("expiresAt", "asc"), { expiresAt: "asc" });
});

test("resolveShareSort rejects unsupported fields and orders", () => {
  assert.throws(() => resolveShareSort("viewCount"), /sortBy must be one of/);
  assert.throws(() => resolveShareSort("createdAt", "sideways"), /sortOrder must be one of/);
});

function makeService(ownerKey: string, calls: string[]) {
  const repository = {
    deleteExpiredAndRevokedForWorkspace: async (id: string) => {
      calls.push(id);
      return 2;
    },
  };
  const workspaces = { findUnique: async () => ({ id: "ws-1", ownerKey }) };
  const audit = { log: async () => undefined };
  return new (SharesService as any)(repository, workspaces, { emit() {} }, audit, {}) as SharesService;
}

test("cleanupForWorkspace deletes only within the owned workspace", async () => {
  const calls: string[] = [];
  const result = await makeService("owner", calls).cleanupForWorkspace("ws-1", "owner");
  assert.deepEqual(result, { deleted: 2 });
  assert.deepEqual(calls, ["ws-1"]);
});

test("cleanupForWorkspace enforces ownership", async () => {
  const calls: string[] = [];
  await assert.rejects(() => makeService("owner", calls).cleanupForWorkspace("ws-1", "intruder"));
  assert.deepEqual(calls, []);
});
