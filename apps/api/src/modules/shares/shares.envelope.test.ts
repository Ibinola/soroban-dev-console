import assert from "node:assert/strict";
import test from "node:test";
import { SharesService } from "./shares.service.js";

test("share list returns data with pagination metadata", async () => {
  const repository = {
    findMany: async () => [{ id: "s1", token: "t" }],
    count: async () => 41,
  };
  const workspaces = { findUnique: async () => ({ id: "ws-1", ownerKey: "owner" }) };
  const prisma = { shareAccessLog: { groupBy: async () => [] } };
  const service = new (SharesService as any)(repository, workspaces, {}, {}, prisma) as SharesService;

  const result = await service.listForWorkspace("ws-1", "owner", { skip: 20, take: 20 });

  assert.equal(result.data[0].id, "s1");
  assert.deepEqual(result.meta, {
    total: 41,
    page: 2,
    pageSize: 20,
    hasNext: true,
    skip: 20,
    take: 20,
  });
});
