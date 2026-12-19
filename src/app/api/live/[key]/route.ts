import { NextResponse } from "next/server";
import { deviceForKey, HISTORY_WINDOW_MS, latestReading, readingsSince } from "@/lib/live";

export const dynamic = "force-dynamic";

const HEADERS = { "Cache-Control": "no-store", "X-Robots-Tag": "noindex, nofollow" };

export async function GET(req: Request, { params }: { params: Promise<{ key: string }> }) {
  const { key } = await params;
  const device = deviceForKey(key);
  if (!device) return NextResponse.json({ error: "Not found" }, { status: 404, headers: HEADERS });

  const now = Date.now();
  const requested = Number(new URL(req.url).searchParams.get("since"));
  const since = Number.isFinite(requested) ? Math.max(requested, now - HISTORY_WINDOW_MS) : now - HISTORY_WINDOW_MS;

  try {
    const rows = await readingsSince(device, since);
    const latest = rows.length ? rows[rows.length - 1] : await latestReading(device);
    return NextResponse.json({ device, now, rows, latest }, { headers: HEADERS });
  } catch (err) {
    console.error("live readings query failed", err);
    return NextResponse.json({ error: "Readings are unavailable right now" }, { status: 502, headers: HEADERS });
  }
}
