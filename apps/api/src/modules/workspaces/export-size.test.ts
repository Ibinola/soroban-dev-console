import assert from "node:assert/strict";
import test from "node:test";
import { PayloadTooLargeException } from "@nestjs/common";
import {
  assertExportWithinLimit,
  DEFAULT_WORKSPACE_EXPORT_MAX_BYTES,
  resolveExportMaxBytes,
} from "./export-size.js";

test("allows a normal export", () => {
  assert.doesNotThrow(() => assertExportWithinLimit({ name: "ok" }));
});

test("rejects an oversized export with a structured error", () => {
  assert.throws(
    () => assertExportWithinLimit({ blob: "x".repeat(200) }, 100),
    (error: unknown) =>
      error instanceof PayloadTooLargeException &&
      (error.getResponse() as { code: string }).code === "WORKSPACE_EXPORT_TOO_LARGE",
  );
});

test("reads the limit from the environment", () => {
  assert.equal(resolveExportMaxBytes({ WORKSPACE_EXPORT_MAX_BYTES: "10" }), 10);
  assert.equal(resolveExportMaxBytes({}), DEFAULT_WORKSPACE_EXPORT_MAX_BYTES);
});
