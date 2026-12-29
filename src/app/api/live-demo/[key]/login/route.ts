import { DEMO_COOKIE, DEMO_SESSION_SECONDS, demoCredentialsOk, isDemoKey, newDemoSession } from "@/lib/demoAuth";

export const dynamic = "force-dynamic";

const HEADERS = { "Cache-Control": "no-store", "X-Robots-Tag": "noindex, nofollow" };

function redirect(location: string, cookie?: string) {
  const headers = new Headers({ ...HEADERS, Location: location });
  if (cookie) headers.append("Set-Cookie", cookie);
  return new Response(null, { status: 303, headers });
}

// Reached only via the proxy rewrite of POST /live/<demo-key>/login.
export async function POST(req: Request, { params }: { params: Promise<{ key: string }> }) {
  const { key } = await params;
  if (!isDemoKey(key)) return new Response("Not found", { status: 404, headers: HEADERS });
  const page = `/live/${encodeURIComponent(key)}`;

  let user = "";
  let password = "";
  try {
    const form = await req.formData();
    user = String(form.get("username") ?? "");
    password = String(form.get("password") ?? "");
  } catch {
    // fall through as a failed login
  }

  if (!demoCredentialsOk(user, password)) {
    await new Promise((r) => setTimeout(r, 600)); // slow down guessing
    return redirect(`${page}?error=1`);
  }

  const cookie = `${DEMO_COOKIE}=${newDemoSession()}; Path=${page}; Max-Age=${DEMO_SESSION_SECONDS}; HttpOnly; Secure; SameSite=Lax`;
  return redirect(page, cookie);
}
