/**
 * A brake on repeated questions, kept in the memory of one function instance: it slows abuse down, it is not a budget.
 * What holds for good is outside the code: the firewall rule on Vercel and the monthly spend cap at the provider.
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

/** Only this site's own pages may ask. Browsers always send one of these headers with a POST; a bare script sends neither. */
export function sameSite(headers: Headers): boolean {
  const site = headers.get("sec-fetch-site");
  if (site) return site === "same-origin";
  const origin = headers.get("origin"), host = headers.get("x-forwarded-host") ?? headers.get("host");
  try { return origin !== null && host !== null && new URL(origin).host === host; } catch { return false; }
}
