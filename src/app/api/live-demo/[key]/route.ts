import { NextResponse } from "next/server";
import { HISTORY_WINDOW_MS, latestReading, readingsSince } from "@/lib/live";
import { cookies } from "next/headers";
import { DEMO_COOKIE, demoSessionValid, isDemoKey } from "@/lib/demoAuth";
import { DEMO_DEVICE, toDemo } from "@/lib/demo";

export const dynamic = "force-dynamic";

const HEADERS = { "Cache-Control": "no-store", "X-Robots-Tag": "noindex, nofollow" };

// Reached only via the proxy rewrite of /live/<demo-key>/readings; checks again here.
export async function GET(req: Request, { params }: { params: Promise<{ key: string }> }) {
  const { key } = await params;
  if (!isDemoKey(key) || !demoSessionValid((await cookies()).get(DEMO_COOKIE)?.value)) {
    return NextResponse.json({ error: "Not found" }, { status: 404, headers: HEADERS });
  }

  const now = Date.now();
  const requested = Number(new URL(req.url).searchParams.get("since"));
  const since = Number.isFinite(requested) ? Math.max(requested, now - HISTORY_WINDOW_MS) : now - HISTORY_WINDOW_MS;

  try {
    const rows = await readingsSince(DEMO_DEVICE, since);
    const latest = rows.length ? rows[rows.length - 1] : await latestReading(DEMO_DEVICE);
    return NextResponse.json(
      { device: DEMO_DEVICE, now, rows: rows.map(toDemo), latest: latest ? toDemo(latest) : null },
      { headers: HEADERS },
    );
  } catch (err) {
    console.error("demo readings query failed", err);
    return NextResponse.json({ error: "Readings are unavailable right now" }, { status: 502, headers: HEADERS });
  }
}
