import { NextResponse, type NextRequest } from "next/server";
import { DEMO_REALM, demoAuthorized, demoConfigured, isDemoKey } from "@/lib/demoAuth";

const NO_INDEX = { "Cache-Control": "no-store", "X-Robots-Tag": "noindex, nofollow" };

/**
 * Only the demo link is handled here. Every other /live/<key> request passes through
 * untouched to the existing live page.
 */
export function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;

  // The internal demo routes are reachable only through the rewrite below.
  if (pathname.startsWith("/live-demo") || pathname.startsWith("/api/live-demo")) {
    return new NextResponse("Not found", { status: 404, headers: NO_INDEX });
  }

  const m = pathname.match(/^\/live\/([^/]+)(\/readings)?\/?$/);
  if (!m) return NextResponse.next();
  let key: string;
  try {
    key = decodeURIComponent(m[1]);
  } catch {
    return NextResponse.next();
  }
  if (!isDemoKey(key)) return NextResponse.next();

  if (!demoConfigured()) return new NextResponse("Not found", { status: 404, headers: NO_INDEX });
  if (!demoAuthorized(req.headers.get("authorization"))) {
    return new NextResponse("Login required", {
      status: 401,
      headers: { ...NO_INDEX, "WWW-Authenticate": `Basic realm="${DEMO_REALM}", charset="UTF-8"` },
    });
  }

  const url = req.nextUrl.clone();
  url.pathname = m[2] ? `/api/live-demo/${encodeURIComponent(key)}` : `/live-demo/${encodeURIComponent(key)}`;
  return NextResponse.rewrite(url);
}

export const config = {
  matcher: ["/live/:path*", "/live-demo/:path*", "/api/live-demo/:path*"],
};
