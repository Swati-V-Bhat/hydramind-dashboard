import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Lock } from "lucide-react";
import { Logo } from "@/components/Logo";
import { isDemoKey } from "@/lib/demoAuth";
import { DEMO_SITE } from "@/lib/demo";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Sign in · HydraMind",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

// Shown at /live/<demo-key> (via the proxy) until the visitor signs in.
export default async function DemoLoginPage({
  params,
  searchParams,
}: {
  params: Promise<{ key: string }>;
  searchParams: Promise<{ error?: string }>;
}) {
  const { key } = await params;
  if (!isDemoKey(key)) notFound();
  const failed = (await searchParams).error !== undefined;
  const base = `/live/${encodeURIComponent(key)}`;

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <Link href="/" aria-label="HydraMind home">
            <Logo />
          </Link>
          <span className="inline-flex items-center gap-1.5 text-xs text-slate-500">
            <Lock className="h-3.5 w-3.5" aria-hidden /> Private demo
          </span>
        </div>
      </header>

      <main className="flex flex-1 items-start justify-center px-4 py-12 sm:py-20">
        <div className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-teal-700">Live demo</p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight">{DEMO_SITE}</h1>
          <p className="mt-1 text-sm text-slate-500">Sign in to see live water-quality readings.</p>

          {failed && (
            <p role="alert" className="mt-5 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
              That username or password isn&apos;t right. Please try again.
            </p>
          )}

          <form method="post" action={`${base}/login`} className="mt-6 space-y-4">
            <div>
              <label htmlFor="username" className="block text-sm font-medium text-slate-700">
                Username
              </label>
              <input
                id="username"
                name="username"
                autoComplete="username"
                required
                autoFocus
                className="mt-1.5 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-base outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20 sm:text-sm"
              />
            </div>
            <div>
              <label htmlFor="password" className="block text-sm font-medium text-slate-700">
                Password
              </label>
              <input
                id="password"
                name="password"
                type="password"
                autoComplete="current-password"
                required
                className="mt-1.5 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-base outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20 sm:text-sm"
              />
            </div>
            <button
              type="submit"
              className="w-full rounded-lg bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-teal-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 focus-visible:ring-offset-2"
            >
              Sign in
            </button>
          </form>
        </div>
      </main>
    </div>
  );
}
