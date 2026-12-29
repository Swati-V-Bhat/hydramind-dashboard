import { DEMO_COOKIE, isDemoKey } from "@/lib/demoAuth";

export const dynamic = "force-dynamic";

const HEADERS = { "Cache-Control": "no-store", "X-Robots-Tag": "noindex, nofollow" };

// Reached only via the proxy rewrite of POST /live/<demo-key>/logout.
export async function POST(_req: Request, { params }: { params: Promise<{ key: string }> }) {
  const { key } = await params;
  if (!isDemoKey(key)) return new Response("Not found", { status: 404, headers: HEADERS });
  const page = `/live/${encodeURIComponent(key)}`;
  const headers = new Headers({ ...HEADERS, Location: page });
  headers.append("Set-Cookie", `${DEMO_COOKIE}=; Path=${page}; Max-Age=0; HttpOnly; Secure; SameSite=Lax`);
  return new Response(null, { status: 303, headers });
}
