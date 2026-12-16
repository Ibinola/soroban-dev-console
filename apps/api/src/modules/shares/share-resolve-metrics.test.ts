import assert from "node:assert/strict";
import test from "node:test";
import { SharesService } from "./shares.service.js";
import { getShareResolveFailureCounts, shareTokenFingerprint } from "./share-resolve-metrics.js";

const TOKEN = "abcdefghijklmnop";

async function failWith(share: unknown, token = TOKEN) {
  const lines: string[] = [];
  const service = new (SharesService as any)({ findUnique: async () => share }, {}, {}, {}, {});
  service.logger = { warn: (line: string) => lines.push(line) };
  await assert.rejects(() => service.resolve(token, "127.0.0.1"));
  return lines.join("\n");
}

for (const [reason, share, token] of [
  ["not_found", null, TOKEN],
  ["malformed", null, "bad token!"],
  ["revoked", { revokedAt: new Date() }, TOKEN],
  ["expired", { expiresAt: new Date(0) }, TOKEN],
] as const) {
  test(`logs and counts a ${reason} resolve failure without the raw token`, async () => {
    const before = getShareResolveFailureCounts()[reason];
    const line = await failWith(share, token);
    assert.equal(getShareResolveFailureCounts()[reason], before + 1);
    assert.equal(JSON.parse(line).reason, reason);
    assert.equal(JSON.parse(line).tokenFingerprint, shareTokenFingerprint(token));
    assert.ok(!line.includes(token));
  });
}
