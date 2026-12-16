import { createHash } from "node:crypto";

/** #1561: why a public share resolve failed. */
export type ShareResolveFailureReason = "malformed" | "not_found" | "revoked" | "expired";

/** Tokens are base64url; anything else could never have been issued. */
const TOKEN_PATTERN = /^[A-Za-z0-9_-]{8,128}$/;

export function isMalformedShareToken(token: string): boolean {
  return !TOKEN_PATTERN.test(token);
}

/** Short one-way hash, so log lines can be correlated without storing the token. */
export function shareTokenFingerprint(token: string): string {
  return createHash("sha256").update(token).digest("hex").slice(0, 12);
}

const counts: Record<ShareResolveFailureReason, number> = {
  malformed: 0,
  not_found: 0,
  revoked: 0,
  expired: 0,
};

/** Count a failure and return the structured line to log. Carries no payload data. */
export function recordShareResolveFailure(
  reason: ShareResolveFailureReason,
  token: string,
  ip?: string,
): string {
  counts[reason] += 1;
  return JSON.stringify({
    message: "share.resolve.failed",
    reason,
    tokenFingerprint: shareTokenFingerprint(token),
    ip: ip ?? "unknown",
  });
}

/** Snapshot of the in-process counters, for a metrics endpoint or test. */
export function getShareResolveFailureCounts(): Record<ShareResolveFailureReason, number> {
  return { ...counts };
}
