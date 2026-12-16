/**
 * Wraps a fetch call with a timeout. Rejects with a TimeoutError after `ms` ms.
 * Addresses #1521: request timeout wrapper for workspace API client fetches.
 */
export class TimeoutError extends Error {
  constructor(public readonly ms: number) {
    super(`Request timed out after ${ms}ms`);
    this.name = "TimeoutError";
  }
}

export function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout>;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new TimeoutError(ms)), ms);
  });
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
}

export const DEFAULT_API_TIMEOUT_MS = 15_000;
