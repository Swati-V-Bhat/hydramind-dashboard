import { createHash, createHmac, timingSafeEqual } from "node:crypto";

/**
 * Password-protected demo link at /live/<HM_DEMO_KEY>.
 *   HM_DEMO_KEY       secret link key (at least 16 characters)
 *   HM_DEMO_USER      login username
 *   HM_DEMO_PASSWORD  login password
 * If any of them is missing, the demo stays closed (404). Values are never logged.
 *
 * Logging in sets a signed, HttpOnly session cookie. Changing any of the three
 * values signs everyone out.
 */

export const DEMO_COOKIE = "hm_demo_session";
export const DEMO_SESSION_SECONDS = 7 * 24 * 60 * 60;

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

/** Checks a submitted username and password against HM_DEMO_USER / HM_DEMO_PASSWORD. */
export function demoCredentialsOk(user: string, password: string) {
  const u = process.env.HM_DEMO_USER;
  const p = process.env.HM_DEMO_PASSWORD;
  if (!u || !p) return false;
  // Evaluate both comparisons so timing doesn't reveal which one failed.
  const userOk = same(user, u);
  const passwordOk = same(password, p);
  return userOk && passwordOk;
}

function sign(payload: string) {
  const secret = digest(
    `hm-demo-session|${process.env.HM_DEMO_KEY}|${process.env.HM_DEMO_USER}|${process.env.HM_DEMO_PASSWORD}`,
  );
  return createHmac("sha256", secret).update(payload).digest("base64url");
}

/** A new session token: "<expiry ms>.<signature>". */
export function newDemoSession() {
  const exp = Date.now() + DEMO_SESSION_SECONDS * 1000;
  return `${exp}.${sign(`v1.${exp}`)}`;
}

export function demoSessionValid(token: string | undefined) {
  if (!token || !demoConfigured()) return false;
  const i = token.indexOf(".");
  if (i < 0) return false;
  const exp = Number(token.slice(0, i));
  if (!Number.isFinite(exp) || exp < Date.now()) return false;
  return same(token.slice(i + 1), sign(`v1.${exp}`));
}
