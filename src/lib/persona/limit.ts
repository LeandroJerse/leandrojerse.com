/**
 * A brake on repeated questions, kept in the memory of one function instance: it slows abuse down, it is not a budget.
 * The hard ceiling is the credit of the AI Gateway account.
 */
export function createLimit(max: number, windowMs: number, keys = 2000) {
  const seen = new Map<string, { n: number; until: number }>();
  return (key: string, now = Date.now()): boolean => {
    const e = seen.get(key);
    if (e && now < e.until) return ++e.n <= max;
    if (seen.size >= keys) { for (const [k, v] of seen) if (now >= v.until) seen.delete(k); if (seen.size >= keys) return false; }
    seen.set(key, { n: 1, until: now + windowMs });
    return true;
  };
}
