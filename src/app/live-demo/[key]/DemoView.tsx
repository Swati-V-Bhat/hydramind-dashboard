"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Line, LineChart, ReferenceArea, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Lock } from "lucide-react";
import { Logo } from "@/components/Logo";

// Same look as src/app/live/[key]/LiveView.tsx, with demo values.

type Field = "ph" | "turbidity" | "orp" | "conductivity";
type Reading = { ts: number } & Partial<Record<Field, number>>;
/** Normal range for treated water. A missing `min` means "under max". */
type Band = { min?: number; max: number };

const POLL_MS = 5 * 60 * 1000;
const HOUR = 60 * 60 * 1000;
const HISTORY_MS = 7 * 24 * HOUR; // matches DEMO_HISTORY_MS on the server
// The box sends every 5 minutes and the page polls every 5 minutes, so allow a few missed sends.
const OFFLINE_AFTER_MS = 15 * 60 * 1000;
// A range counts as available if the history reaches back to within this much of its start.
const RANGE_SLACK_MS = 30 * 60 * 1000;

const METRICS: { field: Field; label: string; unit: string; digits: number; band: Band }[] = [
  { field: "ph", label: "pH", unit: "", digits: 2, band: { min: 6.5, max: 8.5 } },
  { field: "turbidity", label: "Turbidity", unit: "NTU", digits: 1, band: { max: 5 } },
  { field: "orp", label: "ORP", unit: "mV", digits: 1, band: { min: 100, max: 300 } },
  { field: "conductivity", label: "Conductivity", unit: "µS/cm", digits: 0, band: { min: 500, max: 1500 } },
];
// No sensor yet: shown as empty cards tagged "Preview".
const PREVIEW_METRICS: { label: string; unit: string; band: Band }[] = [
  { label: "BOD", unit: "mg/L", band: { max: 10 } },
  { label: "COD", unit: "mg/L", band: { max: 50 } },
];

const RANGES = [
  { id: "12h", label: "12h", ms: 12 * HOUR },
  { id: "24h", label: "24h", ms: 24 * HOUR },
  { id: "3d", label: "3 days", ms: 3 * 24 * HOUR },
  { id: "7d", label: "7 days", ms: 7 * 24 * HOUR },
] as const;
type RangeId = (typeof RANGES)[number]["id"];

const ist = (ts: number, withDate = false) =>
  new Date(ts).toLocaleString("en-IN", {
    timeZone: "Asia/Kolkata",
    hour: "2-digit",
    minute: "2-digit",
    ...(withDate ? { day: "numeric", month: "short", second: "2-digit" } : {}),
  });

const istDay = (ts: number) =>
  new Date(ts).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", day: "numeric", month: "short" });

function ago(ms: number) {
  const s = Math.max(0, Math.round(ms / 1000));
  if (s < 60) return `${s}s ago`;
  const m = Math.round(s / 60);
  if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60);
  if (h < 48) return `${h} h ago`;
  return `${Math.round(h / 24)} days ago`;
}

/** Keep charts light: at most ~600 points. */
function thin(rows: Reading[]) {
  if (rows.length <= 600) return rows;
  const step = Math.ceil(rows.length / 600);
  return rows.filter((_, i) => i % step === 0 || i === rows.length - 1);
}

const num = (n: number) => n.toLocaleString("en-IN");
const signed = (n: number) => (n > 0 ? `+${num(n)}` : num(n));

/** "6.5–8.5", "500–1,500 µS/cm", "under 5 NTU", "+100 to +300 mV" */
function bandText(band: Band, unit: string, field?: Field) {
  const u = unit ? ` ${unit}` : "";
  if (band.min === undefined) return `under ${num(band.max)}${u}`;
  if (field === "orp") return `${signed(band.min)} to ${signed(band.max)}${u}`;
  return `${num(band.min)}–${num(band.max)}${u}`;
}

type Status = "Normal" | "High" | "Low";
function statusOf(v: number, band: Band): Status {
  if (band.min === undefined) return v < band.max ? "Normal" : "High";
  if (v < band.min) return "Low";
  if (v > band.max) return "High";
  return "Normal";
}

const STATUS_STYLE: Record<Status, string> = {
  Normal: "border-emerald-200 bg-emerald-50 text-emerald-700",
  High: "border-rose-200 bg-rose-50 text-rose-700",
  Low: "border-amber-200 bg-amber-50 text-amber-800",
};

function StatusChip({ status }: { status: Status }) {
  return (
    <span className={`rounded-full border px-2 py-0.5 text-[11px] font-medium ${STATUS_STYLE[status]}`}>{status}</span>
  );
}

function PreviewChip() {
  return (
    <span className="rounded-full border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] font-medium text-slate-600">
      Preview
    </span>
  );
}

export default function DemoView({ linkKey, site }: { linkKey: string; site: string }) {
  const [rows, setRows] = useState<Reading[]>([]);
  const [latest, setLatest] = useState<Reading | null>(null);
  const [state, setState] = useState<"loading" | "ok" | "error">("loading");
  const [now, setNow] = useState(() => Date.now());
  const [rangeId, setRangeId] = useState<RangeId>("24h");
  const sinceRef = useRef<number | null>(null);

  useEffect(() => {
    let stopped = false;
    async function load() {
      try {
        const q = sinceRef.current ? `?since=${sinceRef.current}` : "";
        // Below the page's own path, so the session cookie is sent with it.
        const res = await fetch(`/live/${encodeURIComponent(linkKey)}/readings${q}`, { cache: "no-store" });
        if (res.status === 401) {
          // Session expired or signed out elsewhere: reload to show the sign-in page.
          window.location.reload();
          return;
        }
        if (!res.ok) throw new Error(String(res.status));
        const data: { rows: Reading[]; latest: Reading | null } = await res.json();
        if (stopped) return;
        if (data.rows.length) sinceRef.current = data.rows[data.rows.length - 1].ts;
        else if (sinceRef.current === null) sinceRef.current = Date.now() - HISTORY_MS;
        setRows((prev) => {
          const cutoff = Date.now() - HISTORY_MS;
          return [...prev, ...data.rows].filter((r) => r.ts > cutoff);
        });
        if (data.latest) setLatest(data.latest);
        setState("ok");
      } catch {
        if (!stopped) setState("error");
      }
    }
    load();
    const poll = setInterval(load, POLL_MS);
    const tick = setInterval(() => setNow(Date.now()), 1000);
    return () => {
      stopped = true;
      clearInterval(poll);
      clearInterval(tick);
    };
  }, [linkKey]);

  const online = latest !== null && now - latest.ts < OFFLINE_AFTER_MS;

  // A range is available once the history reaches back that far. 12h is always available.
  const oldest = rows.length ? rows[0].ts : null;
  const available = (ms: number) =>
    ms === RANGES[0].ms || (oldest !== null && oldest <= now - ms + RANGE_SLACK_MS);
  const chosen = RANGES.find((r) => r.id === rangeId)!;
  // If the chosen range isn't available yet, show the longest one that is.
  const range = available(chosen.ms) ? chosen : [...RANGES].reverse().find((r) => available(r.ms))!;
  const multiDay = range.ms > 24 * HOUR;
  const chartRows = thin(rows.filter((r) => r.ts > now - range.ms));

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <Link href="/" aria-label="HydraMind home">
            <Logo />
          </Link>
          <div className="flex items-center gap-3 text-xs text-slate-500">
            <span className="inline-flex items-center gap-1.5">
              <Lock className="h-3.5 w-3.5" aria-hidden /> Private demo
            </span>
            <form method="post" action={`/live/${encodeURIComponent(linkKey)}/logout`}>
              <button
                type="submit"
                className="rounded-md border border-slate-200 px-2 py-1 font-medium text-slate-600 hover:bg-slate-50"
              >
                Log out
              </button>
            </form>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-teal-700">Live demo</p>
            <h1 className="mt-1 truncate text-2xl font-semibold tracking-tight sm:text-3xl">{site}</h1>
          </div>
          <StatusPill state={state} online={online} />
        </div>

        <p className="mt-2 text-sm text-slate-500">
          {state === "loading" && "Loading readings…"}
          {state === "error" && "Couldn't reach the server. Retrying every 5 minutes."}
          {state === "ok" && latest && (
            <>
              Last reading {ist(latest.ts, true)} IST · {ago(now - latest.ts)}
            </>
          )}
          {state === "ok" && !latest && "No readings yet. They will appear here as soon as the device sends its first one."}
        </p>

        <section className="mt-6 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3" aria-label="Latest values">
          {METRICS.map((m) => {
            const v = latest?.[m.field];
            return (
              <div key={m.field} className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
                <p className="text-sm font-medium text-slate-500">{m.label}</p>
                <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1">
                  <p className={`text-3xl font-semibold tabular-nums tracking-tight ${online ? "" : "text-slate-400"}`}>
                    {v === undefined ? "—" : v.toFixed(m.digits)}
                    {m.unit && <span className="ml-1 text-sm font-normal text-slate-400">{m.unit}</span>}
                  </p>
                  {v !== undefined && <StatusChip status={statusOf(v, m.band)} />}
                </div>
                <p className="mt-1.5 text-xs text-slate-500">Normal: {bandText(m.band, m.unit, m.field)}</p>
              </div>
            );
          })}
          {PREVIEW_METRICS.map((m) => (
            <div key={m.label} className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm font-medium text-slate-500">{m.label}</p>
                <PreviewChip />
              </div>
              <p className="mt-2 text-3xl font-semibold tabular-nums tracking-tight text-slate-300">
                —<span className="ml-1 text-sm font-normal text-slate-400">{m.unit}</span>
              </p>
              <p className="mt-1.5 text-xs text-slate-500">Normal: {bandText(m.band, m.unit)}</p>
            </div>
          ))}
        </section>

        <section className="mt-8" aria-label="History">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-sm font-semibold text-slate-700">Last {range.label}</h2>
            <div role="group" aria-label="Time range" className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5">
              {RANGES.map((r) => {
                const ok = available(r.ms);
                const active = r.id === range.id;
                return (
                  <button
                    key={r.id}
                    type="button"
                    disabled={!ok}
                    aria-pressed={active}
                    title={ok ? undefined : `Not enough data yet for ${r.label}`}
                    onClick={() => setRangeId(r.id)}
                    className={`rounded-md px-3 py-1 text-xs font-medium ${
                      active
                        ? "bg-teal-700 text-white"
                        : ok
                          ? "text-slate-600 hover:bg-slate-50"
                          : "cursor-not-allowed text-slate-300"
                    }`}
                  >
                    {r.label}
                  </button>
                );
              })}
            </div>
          </div>
          {chartRows.length === 0 ? (
            <div className="mt-3 rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center text-sm text-slate-500">
              No readings in the last {range.label}.
            </div>
          ) : (
            <div className="mt-3 grid gap-4 md:grid-cols-2">
              {METRICS.map((m) => (
                <div key={m.field} className="rounded-2xl border border-slate-200 bg-white p-4">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <p className="text-sm font-medium text-slate-600">
                      {m.label} {m.unit && <span className="text-slate-400">({m.unit})</span>}
                    </p>
                    <p className="text-xs text-slate-400">
                      <span className="mr-1 inline-block h-2 w-3 rounded-sm bg-emerald-500/15 align-middle" aria-hidden />
                      Normal {bandText(m.band, m.unit, m.field)}
                    </p>
                  </div>
                  <div className="mt-2 h-40">
                    {!chartRows.some((r) => r[m.field] !== undefined) ? (
                      <div className="flex h-full items-center justify-center text-sm text-slate-400">
                        No {m.label} readings in this period
                      </div>
                    ) : (
                      <ResponsiveContainer width="100%" height="100%">
                        <LineChart data={chartRows} margin={{ top: 4, right: 8, bottom: 0, left: -12 }}>
                          <ReferenceArea
                            y1={m.band.min ?? 0}
                            y2={m.band.max}
                            fill="#10b981"
                            fillOpacity={0.12}
                            stroke="none"
                            ifOverflow="extendDomain"
                          />
                          <XAxis
                            dataKey="ts"
                            type="number"
                            scale="time"
                            domain={["dataMin", "dataMax"]}
                            tickFormatter={(t) => (multiDay ? istDay(t) : ist(t))}
                            tick={{ fontSize: 11, fill: "#64748b" }}
                            tickLine={false}
                            axisLine={{ stroke: "#e2e8f0" }}
                            minTickGap={40}
                          />
                          <YAxis
                            domain={["auto", "auto"]}
                            tick={{ fontSize: 11, fill: "#64748b" }}
                            tickLine={false}
                            axisLine={false}
                            width={52}
                          />
                          <Tooltip
                            labelFormatter={(t) => `${ist(Number(t), true)} IST`}
                            formatter={(v) => [Number(v).toFixed(m.digits) + (m.unit ? ` ${m.unit}` : ""), m.label]}
                            contentStyle={{ borderRadius: 12, borderColor: "#e2e8f0", fontSize: 12 }}
                          />
                          <Line
                            type="linear"
                            dataKey={m.field}
                            stroke="#0d9488"
                            strokeWidth={2}
                            dot={chartRows.length <= 60 ? { r: 2.5, fill: "#0d9488", strokeWidth: 0 } : false}
                            connectNulls
                            isAnimationActive={false}
                          />
                        </LineChart>
                      </ResponsiveContainer>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <p className="mt-10 text-xs text-slate-400">Updates every 5 minutes.</p>
        <p className="mt-1 text-xs text-slate-400">pH and EC values are simulated for this demo.</p>
      </main>
    </div>
  );
}

function StatusPill({ state, online }: { state: string; online: boolean }) {
  if (state === "loading") return null;
  const on = state === "ok" && online;
  return (
    <span
      className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-sm font-medium ${
        on ? "border-emerald-200 bg-emerald-50 text-emerald-700" : "border-slate-200 bg-white text-slate-600"
      }`}
    >
      <span className={`h-2 w-2 rounded-full ${on ? "bg-emerald-500" : "bg-slate-400"}`} aria-hidden />
      {on ? "Online" : "Offline"}
    </span>
  );
}
