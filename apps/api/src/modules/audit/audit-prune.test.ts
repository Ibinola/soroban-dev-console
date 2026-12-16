import assert from "node:assert/strict";
import test from "node:test";
import { plainToInstance } from "class-transformer";
import { validate } from "class-validator";
import { AuditService } from "../../lib/audit.service.js";
import { AuditController } from "./audit.controller.js";
import { PruneAuditLogsDto } from "./prune-audit-logs.dto.js";

async function errorsFor(olderThanDays: number) {
  return validate(plainToInstance(PruneAuditLogsDto, { olderThanDays }));
}

test("olderThanDays outside the allowed range is invalid", async () => {
  assert.equal((await errorsFor(0)).length, 1);
  assert.equal((await errorsFor(3651)).length, 1);
  assert.equal((await errorsFor(30)).length, 0);
});

test("service reports a zero deleted count", async () => {
  const fake = {
    prisma: { auditLog: { deleteMany: async () => ({ count: 0 }) } },
    logger: { log() {} },
    getRetentionDays: () => 90,
  };
  const result = await AuditService.prototype.prune.call(fake, 30);
  assert.deepEqual(result, { pruned: 0, deleted: 0, olderThanDays: 30 });
});

test("controller passes the bound through to the service", async () => {
  let received: number | undefined;
  const service = { prune: async (days?: number) => (received = days) } as unknown as AuditService;
  await new AuditController(service).prune({ olderThanDays: 7 });
  assert.equal(received, 7);
});
