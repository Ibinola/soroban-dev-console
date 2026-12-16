const TX_HASH_PATTERN = /^[0-9a-f]{64}$/;

/** Trim and lower-case; returns null unless the result is 64 hex characters. */
export function normalizeTxHash(input: unknown): string | null {
  if (typeof input !== "string") return null;
  const value = input.trim().toLowerCase();
  return TX_HASH_PATTERN.test(value) ? value : null;
}

export function isValidTxHash(input: unknown): boolean {
  return normalizeTxHash(input) !== null;
}
