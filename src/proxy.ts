import { NextResponse, type NextRequest } from "next/server";
import { DEMO_COOKIE, demoConfigured, demoSessionValid, isDemoKey } from "@/lib/demoAuth";

const NO_INDEX = { "Cache-Control": "no-store", "X-Robots-Tag": "noindex, nofollow" };

/**
 * Only the demo link is handled here. Every other /live/<key> request passes through
 * untouched to the existing live page.
 *
 *   /live/<demo-key>           demo page, or the sign-in page if not logged in
 *   /live/<demo-key>/readings  demo data (logged in only)
 *   /live/<demo-key>/login     POST: sign in
 *   /live/<demo-key>/logout    POST: sign out
 */
export function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;

  // The internal demo routes are reachable only through the rewrites below.
  if (pathname.startsWith("/live-demo") || pathname.startsWith("/api/live-demo")) {
    return new NextResponse("Not found", { status: 404, headers: NO_INDEX });
  }

  const m = pathname.match(/^\/live\/([^/]+)(?:\/(readings|login|logout))?\/?$/);
  if (!m) return NextResponse.next();
  let key: string;
  try {
    key = decodeURIComponent(m[1]);
  } catch {
    return NextResponse.next();
  }
  if (!isDemoKey(key)) return NextResponse.next();
  if (!demoConfigured()) return new NextResponse("Not found", { status: 404, headers: NO_INDEX });

  const k = encodeURIComponent(key);
  const action = m[2];
  const rewrite = (path: string) => {
    const url = req.nextUrl.clone();
    url.pathname = path;
    return NextResponse.rewrite(url);
  };

  if (action === "login" || action === "logout") {
    if (req.method !== "POST") return NextResponse.redirect(new URL(`/live/${k}`, req.url), 303);
    return rewrite(`/api/live-demo/${k}/${action}`);
  }

  const loggedIn = demoSessionValid(req.cookies.get(DEMO_COOKIE)?.value);
  if (action === "readings") {
    return loggedIn
      ? rewrite(`/api/live-demo/${k}`)
      : NextResponse.json({ error: "Login required" }, { status: 401, headers: NO_INDEX });
  }
  return rewrite(loggedIn ? `/live-demo/${k}` : `/live-demo/${k}/login`);
}

export const config = {
  matcher: ["/live/:path*", "/live-demo/:path*", "/api/live-demo/:path*"],
};
