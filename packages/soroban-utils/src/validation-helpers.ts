export function isValidSorobanContractId(value: string): boolean {
  return /^C[A-Z2-7]{55}$/.test(value.trim());
}

export function isValidTransactionHash(value: string): boolean {
  return /^[a-fA-F0-9]{64}$/.test(value.trim());
}

export function safeJsonParse<T>(value: string): { ok: true; value: T } | { ok: false; error: string } {
  try {
    return { ok: true, value: JSON.parse(value) as T };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Invalid JSON" };
  }
}
