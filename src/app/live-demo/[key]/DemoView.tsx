"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Lock } from "lucide-react";
import { Logo } from "@/components/Logo";

// Same look as src/app/live/[key]/LiveView.tsx, with demo values and source tags.

type Field = "ph" | "turbidity" | "orp" | "conductivity";
type Reading = { ts: number } & Partial<Record<Field, number>>;
type Tag = "Simulated" | "Calibration pending";

const POLL_MS = 10_000;
const WINDOW_MS = 24 * 60 * 60 * 1000;
const OFFLINE_AFTER_MS = 5 * 60 * 1000;

const METRICS: { field: Field; label: string; unit: string; digits: number; tag: Tag }[] = [
  { field: "ph", label: "pH", unit: "", digits: 2, tag: "Simulated" },
  { field: "turbidity", label: "Turbidity", unit: "NTU", digits: 1, tag: "Calibration pending" },
  { field: "orp", label: "ORP", unit: "mV", digits: 1, tag: "Calibration pending" },
  { field: "conductivity", label: "Conductivity", unit: "µS/cm", digits: 0, tag: "Simulated" },
];

const ist = (ts: number, withDate = false) =>
  new Date(ts).toLocaleString("en-IN", {
    timeZone: "Asia/Kolkata",
    hour: "2-digit",
    minute: "2-digit",
    ...(withDate ? { day: "numeric", month: "short", second: "2-digit" } : {}),
  });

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

function TagChip({ tag }: { tag: Tag }) {
  const sim = tag === "Simulated";
  return (
    <span
      className={`rounded-full border px-2 py-0.5 text-[11px] font-medium ${
        sim ? "border-violet-200 bg-violet-50 text-violet-700" : "border-amber-200 bg-amber-50 text-amber-800"
      }`}
    >
      {tag}
    </span>
  );
}

export default function DemoView({ linkKey, device }: { linkKey: string; device: string }) {
  const [rows, setRows] = useState<Reading[]>([]);
  const [latest, setLatest] = useState<Reading | null>(null);
  const [state, setState] = useState<"loading" | "ok" | "error">("loading");
  const [now, setNow] = useState(() => Date.now());
  const sinceRef = useRef<number | null>(null);

  useEffect(() => {
    let stopped = false;
    async function load() {
      try {
        const q = sinceRef.current ? `?since=${sinceRef.current}` : "";
        // Below the page's own path, so the browser re-sends the login automatically.
        const res = await fetch(`/live/${encodeURIComponent(linkKey)}/readings${q}`, { cache: "no-store" });
        if (!res.ok) throw new Error(String(res.status));
        const data: { rows: Reading[]; latest: Reading | null } = await res.json();
        if (stopped) return;
        if (data.rows.length) sinceRef.current = data.rows[data.rows.length - 1].ts;
        else if (sinceRef.current === null) sinceRef.current = Date.now() - WINDOW_MS;
        setRows((prev) => {
          const cutoff = Date.now() - WINDOW_MS;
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
  const chartRows = thin(rows);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <Link href="/" aria-label="HydraMind home">
            <Logo />
          </Link>
          <span className="inline-flex items-center gap-1.5 text-xs text-slate-500">
            <Lock className="h-3.5 w-3.5" aria-hidden /> Demo · login required
          </span>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <p className="mb-6 rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-sm text-amber-900">
          Demo: pH and conductivity are simulated; turbidity and ORP are real {device} readings ×10, calibration pending.
        </p>

        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-teal-700">Live demo</p>
            <h1 className="mt-1 truncate text-2xl font-semibold tracking-tight sm:text-3xl">{device}</h1>
          </div>
          <StatusPill state={state} online={online} />
        </div>

        <p className="mt-2 text-sm text-slate-500">
          {state === "loading" && "Loading readings…"}
          {state === "error" && "Couldn't reach the server. Retrying every 10 seconds."}
          {state === "ok" && latest && (
            <>
              Last reading {ist(latest.ts, true)} IST · {ago(now - latest.ts)}
            </>
          )}
          {state === "ok" && !latest && "No readings yet. They will appear here as soon as the device sends its first one."}
        </p>

        <section className="mt-6 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4" aria-label="Latest values">
          {METRICS.map((m) => {
            const v = latest?.[m.field];
            return (
              <div key={m.field} className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm font-medium text-slate-500">{m.label}</p>
                  <TagChip tag={m.tag} />
                </div>
                <p className={`mt-2 text-3xl font-semibold tabular-nums tracking-tight ${online ? "" : "text-slate-400"}`}>
                  {v === undefined ? "—" : v.toFixed(m.digits)}
                  {m.unit && <span className="ml-1 text-sm font-normal text-slate-400">{m.unit}</span>}
                </p>
              </div>
            );
          })}
        </section>

        <section className="mt-8" aria-label="Last 24 hours">
          <h2 className="text-sm font-semibold text-slate-700">Last 24 hours</h2>
          {chartRows.length === 0 ? (
            <div className="mt-3 rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center text-sm text-slate-500">
              No readings in the last 24 hours.
            </div>
          ) : (
            <div className="mt-3 grid gap-4 md:grid-cols-2">
              {METRICS.map((m) => (
                <div key={m.field} className="rounded-2xl border border-slate-200 bg-white p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-sm font-medium text-slate-600">
                      {m.label} {m.unit && <span className="text-slate-400">({m.unit})</span>}
                    </p>
                    <TagChip tag={m.tag} />
                  </div>
                  <div className="mt-2 h-40">
                    {!chartRows.some((r) => r[m.field] !== undefined) ? (
                      <div className="flex h-full items-center justify-center text-sm text-slate-400">
                        No {m.label} readings in this period
                      </div>
                    ) : (
                      <ResponsiveContainer width="100%" height="100%">
                        <LineChart data={chartRows} margin={{ top: 4, right: 8, bottom: 0, left: -12 }}>
                          <XAxis
                            dataKey="ts"
                            type="number"
                            scale="time"
                            domain={["dataMin", "dataMax"]}
                            tickFormatter={(t) => ist(t)}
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
                            width={44}
                          />
                          <Tooltip
                            labelFormatter={(t) => `${ist(Number(t), true)} IST`}
                            formatter={(v) => [
                              Number(v).toFixed(m.digits) + (m.unit ? ` ${m.unit}` : ""),
                              `${m.label} (${m.tag.toLowerCase()})`,
                            ]}
                            contentStyle={{ borderRadius: 12, borderColor: "#e2e8f0", fontSize: 12 }}
                          />
                          <Line
                            type="linear"
                            dataKey={m.field}
                            stroke="#0d9488"
                            strokeWidth={2}
                            strokeDasharray={m.tag === "Simulated" ? "4 3" : undefined}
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

        <p className="mt-10 text-xs text-slate-400">Updates every 10 seconds. Demo values; not for compliance use.</p>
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
