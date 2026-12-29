import { createHash, timingSafeEqual } from "node:crypto";

/**
 * Password-protected demo link at /live/<HM_DEMO_KEY>.
 *   HM_DEMO_KEY       secret link key (at least 16 characters)
 *   HM_DEMO_USER      login username
 *   HM_DEMO_PASSWORD  login password
 * If any of them is missing, the demo stays closed (404). Values are never logged.
 */

export const DEMO_REALM = "HydraMind demo";

function digest(s: string) {
  return createHash("sha256").update(s).digest();
}

function same(a: string, b: string) {
  return timingSafeEqual(digest(a), digest(b));
}

export function demoConfigured() {
  const key = process.env.HM_DEMO_KEY ?? "";
  return key.length >= 16 && !!process.env.HM_DEMO_USER && !!process.env.HM_DEMO_PASSWORD;
}

/** True if `key` is the demo link key. Constant-time comparison. */
export function isDemoKey(key: string) {
  const demoKey = process.env.HM_DEMO_KEY ?? "";
  if (demoKey.length < 16 || !key) return false;
  return same(key, demoKey);
}

/** Checks an HTTP Basic `Authorization` header against HM_DEMO_USER / HM_DEMO_PASSWORD. */
export function demoAuthorized(header: string | null) {
  const user = process.env.HM_DEMO_USER;
  const password = process.env.HM_DEMO_PASSWORD;
  if (!user || !password || !header?.startsWith("Basic ")) return false;
  let decoded: string;
  try {
    decoded = Buffer.from(header.slice(6).trim(), "base64").toString("utf8");
  } catch {
    return false;
  }
  const i = decoded.indexOf(":");
  if (i < 0) return false;
  // Evaluate both comparisons so timing doesn't reveal which one failed.
  const userOk = same(decoded.slice(0, i), user);
  const passwordOk = same(decoded.slice(i + 1), password);
  return userOk && passwordOk;
}
