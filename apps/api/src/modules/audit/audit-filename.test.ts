import assert from "node:assert/strict";
import test from "node:test";
import { MAX_EXPORT_FILENAME_LENGTH, sanitizeExportFilename } from "./audit-export.js";

test("keeps a normal export filename", () => {
  assert.equal(sanitizeExportFilename("audit-log-2026-01-02.csv"), "audit-log-2026-01-02.csv");
});

test("removes unsafe characters and traversal", () => {
  const safe = sanitizeExportFilename('../..\\evil"\r\nname.csv');
  assert.match(safe, /^[A-Za-z0-9_-][A-Za-z0-9._-]*$/);
  assert.ok(!safe.includes(".."));
});

test("caps long names and keeps the extension", () => {
  const safe = sanitizeExportFilename(`${"a".repeat(500)}.json`);
  assert.equal(safe.length, MAX_EXPORT_FILENAME_LENGTH);
  assert.ok(safe.endsWith(".json"));
});

test("falls back when nothing safe remains", () => {
  assert.equal(sanitizeExportFilename("///"), "audit-log");
});
