import { PayloadTooLargeException } from "@nestjs/common";

/** #1560: largest workspace export (serialized JSON) the API will return. */
export const DEFAULT_WORKSPACE_EXPORT_MAX_BYTES = 5_000_000;
export const WORKSPACE_EXPORT_MAX_BYTES_ENV = "WORKSPACE_EXPORT_MAX_BYTES";

export function resolveExportMaxBytes(env: NodeJS.ProcessEnv = process.env): number {
  const configured = Number(env[WORKSPACE_EXPORT_MAX_BYTES_ENV]);
  return Number.isInteger(configured) && configured > 0
    ? configured
    : DEFAULT_WORKSPACE_EXPORT_MAX_BYTES;
}

/** Throws a structured 413 when the payload is over the limit. */
export function assertExportWithinLimit(payload: unknown, maxBytes = resolveExportMaxBytes()): void {
  const size = Buffer.byteLength(JSON.stringify(payload), "utf8");
  if (size > maxBytes) {
    throw new PayloadTooLargeException({
      code: "WORKSPACE_EXPORT_TOO_LARGE",
      message: `Workspace export is ${size} bytes, above the ${maxBytes} byte limit`,
      details: { sizeBytes: size, maxBytes },
    });
  }
}
