import "server-only";
import { createHash } from "node:crypto";
import type { Reading } from "@/lib/live";

/** The demo always shows this box. The history query filters on it, so TEST_01 rows never appear. */
export const DEMO_DEVICE = "NITK_STP_01";
/** Site name shown on the demo page. */
export const DEMO_SITE = "Aquarelle";
/** The demo page offers ranges up to 7 days. */
export const DEMO_HISTORY_MS = 7 * 24 * 60 * 60 * 1000;

export type DemoReading = { ts: number; ph: number; conductivity: number; turbidity?: number; orp?: number };

/** Deterministic value in [0, 1) per timestamp, so a reading looks the same on every poll. */
function noise(ts: number, salt: string) {
  return createHash("sha256").update(`${salt}:${ts}`).digest().readUInt32BE(0) / 2 ** 32;
}

/**
 * pH (~7.3 ± 0.15) and conductivity (~700 ± 20 µS/cm) are simulated.
 * Turbidity and ORP are the box's raw readings.
 */
export function toDemo(r: Reading): DemoReading {
  return {
    ts: r.ts,
    ph: 7.3 + (noise(r.ts, "ph") - 0.5) * 0.3,
    conductivity: 700 + (noise(r.ts, "conductivity") - 0.5) * 40,
    turbidity: r.turbidity,
    orp: r.orp,
  };
}
