import { Activity, ArrowRight, Cloud, Cpu, Droplets, FlaskConical, LineChart, MapPin, Waves, Wind } from "lucide-react";
import { Logo } from "@/components/Logo";

const CONTACT_EMAIL = "swati@hydramind.in";
const MAILTO = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent("HydraMind pilot")}`;

const PARAMETERS = [
  {
    icon: FlaskConical,
    name: "pH",
    body: "Flags acidic or alkaline shocks from the inlet before they upset the biology downstream.",
  },
  {
    icon: Waves,
    name: "Turbidity",
    body: "Tracks suspended solids at the outlet: the clearest sign that settling or filtration is slipping.",
  },
  {
    icon: Droplets,
    name: "TDS",
    body: "Shows dissolved-salt load so you know whether treated water is fit for reuse or gardening.",
  },
  {
    icon: Wind,
    name: "Dissolved oxygen",
    body: "Tells you if aeration is doing its job, and where blower energy is being wasted.",
  },
];

const STEPS = [
  {
    icon: Cpu,
    title: "Sensor node at the plant",
    body: "A compact, low-cost node sits in the treated-water channel and samples four parameters continuously.",
  },
  {
    icon: Cloud,
    title: "Secure cloud pipeline",
    body: "Readings stream over an encrypted connection to AWS IoT, and every one is stored with 90 days of history.",
  },
  {
    icon: LineChart,
    title: "Live dashboard",
    body: "Operators and managers open a private link to see current values and the last 24 hours, on any phone.",
  },
];

export default function Home() {
  return (
    <div className="bg-white text-slate-900">
      <header className="sticky top-0 z-20 border-b border-slate-200/70 bg-white/85 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <a href="#top" aria-label="HydraMind home">
            <Logo />
          </a>
          <nav className="hidden items-center gap-8 text-sm text-slate-600 md:flex">
            <a href="#how" className="hover:text-slate-900">
              How it works
            </a>
            <a href="#parameters" className="hover:text-slate-900">
              What we measure
            </a>
            <a href="#pilot" className="hover:text-slate-900">
              Pilot
            </a>
          </nav>
          <a
            href={MAILTO}
            className="rounded-full bg-slate-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-slate-700"
          >
            Get in touch
          </a>
        </div>
      </header>

      <main id="top">
        {/* Hero */}
        <section className="relative overflow-hidden">
          <div
            className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[520px] bg-[radial-gradient(60%_60%_at_70%_0%,#ccfbf1_0%,transparent_70%)]"
            aria-hidden
          />
          <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 pb-20 pt-16 sm:px-6 md:pt-24 lg:grid-cols-[1.1fr_0.9fr]">
            <div>
              <p className="inline-flex items-center gap-2 rounded-full border border-teal-200 bg-teal-50 px-3 py-1 text-xs font-semibold text-teal-800">
                <span className="h-1.5 w-1.5 rounded-full bg-teal-500" aria-hidden />
                Pilot running at NITK Surathkal
              </p>
              <h1 className="mt-6 text-4xl font-semibold leading-[1.08] tracking-tight sm:text-5xl lg:text-6xl">
                Know what leaves your sewage plant, <span className="text-teal-700">as it happens.</span>
              </h1>
              <p className="mt-6 max-w-xl text-lg leading-relaxed text-slate-600">
                HydraMind monitors treated water around the clock and puts pH, turbidity, TDS and dissolved oxygen on a
                live dashboard, so problems surface in minutes instead of at the next lab test.
              </p>
              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <a
                  href={MAILTO}
                  className="inline-flex items-center justify-center gap-2 rounded-full bg-teal-700 px-6 py-3 text-sm font-semibold text-white transition hover:bg-teal-800"
                >
                  Run a pilot at your plant <ArrowRight className="h-4 w-4" aria-hidden />
                </a>
                <a
                  href="#how"
                  className="inline-flex items-center justify-center rounded-full border border-slate-300 px-6 py-3 text-sm font-semibold text-slate-800 transition hover:border-slate-400 hover:bg-slate-50"
                >
                  How it works
                </a>
              </div>
            </div>

            <ProductPreview />
          </div>
        </section>

        {/* Numbers */}
        <section className="border-y border-slate-200 bg-slate-50">
          <dl className="mx-auto grid max-w-6xl gap-8 px-4 py-12 sm:grid-cols-3 sm:px-6">
            <Stat value="~28%" label="of sewage generated in India's cities is actually treated" note="CPCB, 2021" />
            <Stat value="4" label="water-quality parameters measured continuously at the outlet" />
            <Stat value="90 days" label="of reading history kept for every device, ready for audits" />
          </dl>
        </section>

        {/* Problem */}
        <section className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
          <div className="grid gap-10 lg:grid-cols-2">
            <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">
              Grab samples miss everything that happens between them.
            </h2>
            <div className="space-y-4 text-lg leading-relaxed text-slate-600">
              <p>
                Most sewage treatment plants check water quality by hand, often once a day or less. A shock load at 2 am
                or a blower that trips on Sunday goes unnoticed until it shows up in a report, or in a complaint.
              </p>
              <p>
                HydraMind gives operators a continuous view of the plant for a fraction of what conventional online
                analysers cost.
              </p>
            </div>
          </div>
        </section>

        {/* How it works */}
        <section id="how" className="scroll-mt-20 bg-slate-50 py-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <SectionHead eyebrow="How it works" title="From the channel to your phone in seconds." />
            <ol className="mt-12 grid gap-5 md:grid-cols-3">
              {STEPS.map((s, i) => (
                <li key={s.title} className="rounded-2xl border border-slate-200 bg-white p-6">
                  <div className="flex items-center justify-between">
                    <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
                      <s.icon className="h-5 w-5" aria-hidden />
                    </span>
                    <span className="font-mono text-sm text-slate-400">0{i + 1}</span>
                  </div>
                  <h3 className="mt-5 text-lg font-semibold">{s.title}</h3>
                  <p className="mt-2 leading-relaxed text-slate-600">{s.body}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* Parameters */}
        <section id="parameters" className="mx-auto max-w-6xl scroll-mt-20 px-4 py-20 sm:px-6">
          <SectionHead eyebrow="What we measure" title="Four signals that tell you how the plant is doing." />
          <div className="mt-12 grid gap-5 sm:grid-cols-2">
            {PARAMETERS.map((p) => (
              <div key={p.name} className="flex gap-4 rounded-2xl border border-slate-200 p-6">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
                  <p.icon className="h-5 w-5" aria-hidden />
                </span>
                <div>
                  <h3 className="text-lg font-semibold">{p.name}</h3>
                  <p className="mt-1 leading-relaxed text-slate-600">{p.body}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Pilot */}
        <section id="pilot" className="scroll-mt-20 px-4 pb-20 sm:px-6">
          <div className="mx-auto max-w-6xl overflow-hidden rounded-3xl bg-slate-900 text-white">
            <div className="grid gap-10 p-8 sm:p-12 lg:grid-cols-[1.2fr_0.8fr] lg:items-center">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-teal-300">Pilot</p>
                <h2 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">
                  Now running at the NITK Surathkal sewage treatment plant.
                </h2>
                <p className="mt-4 max-w-xl text-lg leading-relaxed text-slate-300">
                  We&apos;re looking for a few more plants, municipal, campus or residential, to help prove
                  HydraMind in the field. If you run an STP, we&apos;d like to hear from you.
                </p>
                <a
                  href={MAILTO}
                  className="mt-8 inline-flex items-center gap-2 rounded-full bg-white px-6 py-3 text-sm font-semibold text-slate-900 transition hover:bg-teal-50"
                >
                  Talk to us about a pilot <ArrowRight className="h-4 w-4" aria-hidden />
                </a>
              </div>
              <ul className="space-y-4 text-slate-200">
                {[
                  [MapPin, "NITK campus STP, Surathkal, Karnataka"],
                  [Activity, "pH · turbidity · TDS · dissolved oxygen"],
                  [Cloud, "Readings streamed to AWS (Mumbai region)"],
                ].map(([Icon, text]) => {
                  const I = Icon as typeof MapPin;
                  return (
                    <li key={text as string} className="flex items-start gap-3">
                      <I className="mt-0.5 h-5 w-5 shrink-0 text-teal-300" aria-hidden />
                      <span>{text as string}</span>
                    </li>
                  );
                })}
              </ul>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200">
        <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-8 text-sm text-slate-500 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <Logo />
          <p>
            © {new Date().getFullYear()} HydraMind ·{" "}
            <a href={MAILTO} className="hover:text-slate-800">
              {CONTACT_EMAIL}
            </a>
          </p>
        </div>
      </footer>
    </div>
  );
}

function SectionHead({ eyebrow, title }: { eyebrow: string; title: string }) {
  return (
    <div className="max-w-2xl">
      <p className="text-xs font-semibold uppercase tracking-[0.14em] text-teal-700">{eyebrow}</p>
      <h2 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">{title}</h2>
    </div>
  );
}

function Stat({ value, label, note }: { value: string; label: string; note?: string }) {
  return (
    <div>
      <dt className="text-4xl font-semibold tracking-tight text-slate-900">{value}</dt>
      <dd className="mt-2 text-slate-600">
        {label}
        {note && <span className="block text-xs text-slate-400">Source: {note}</span>}
      </dd>
    </div>
  );
}

/** Illustrative dashboard card for the hero. Values are sample data. */
function ProductPreview() {
  const cards = [
    ["pH", "7.24", ""],
    ["Turbidity", "4.8", "NTU"],
    ["TDS", "612", "mg/L"],
    ["Dissolved O₂", "5.6", "mg/L"],
  ];
  const line = "M0 38 C 20 30, 35 34, 55 26 S 90 30, 110 20 S 150 24, 170 14 S 200 18, 220 12";
  return (
    <div className="relative mx-auto w-full max-w-md lg:max-w-none">
      <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-[0_30px_80px_-30px_rgba(15,23,42,0.35)] sm:p-6">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-slate-500">Outlet · STP</p>
            <p className="font-semibold">Treated water</p>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" aria-hidden /> Online
          </span>
        </div>
        <div className="mt-5 grid grid-cols-2 gap-3">
          {cards.map(([k, v, u]) => (
            <div key={k} className="rounded-xl border border-slate-100 bg-slate-50 p-3">
              <p className="text-xs text-slate-500">{k}</p>
              <p className="mt-1 text-xl font-semibold tabular-nums">
                {v}
                {u && <span className="ml-1 text-xs font-normal text-slate-400">{u}</span>}
              </p>
            </div>
          ))}
        </div>
        <div className="mt-4 rounded-xl border border-slate-100 p-3">
          <p className="text-xs text-slate-500">Turbidity · last 24 h</p>
          <svg viewBox="0 0 220 48" className="mt-2 h-14 w-full" preserveAspectRatio="none" aria-hidden>
            <path d={`${line} L220 48 L0 48 Z`} fill="#ccfbf1" opacity="0.6" />
            <path d={line} fill="none" stroke="#0d9488" strokeWidth="2" vectorEffect="non-scaling-stroke" />
          </svg>
        </div>
        <p className="mt-3 text-[11px] text-slate-400">Sample data for illustration</p>
      </div>
    </div>
  );
}
