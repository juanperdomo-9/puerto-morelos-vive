import "server-only";

/**
 * Small in-memory sliding-window limiter. Good enough for a single Render
 * instance; resets on deploy. Used for login attempts.
 */
const hits = new Map<string, number[]>();

export function tooManyAttempts(key: string, max: number, windowMs: number): boolean {
  const now = Date.now();
  const recent = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
  hits.set(key, recent);
  return recent.length >= max;
}

export function recordAttempt(key: string) {
  const list = hits.get(key) ?? [];
  list.push(Date.now());
  hits.set(key, list);
}

export function clearAttempts(key: string) {
  hits.delete(key);
}
