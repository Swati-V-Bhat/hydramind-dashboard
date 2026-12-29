import type { Metadata } from "next";
import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { DEMO_COOKIE, demoSessionValid, isDemoKey } from "@/lib/demoAuth";
import { DEMO_SITE } from "@/lib/demo";
import DemoView from "./DemoView";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Live demo · HydraMind",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

// Reached only via the proxy rewrite of /live/<demo-key>; checks again here.
export default async function DemoPage({ params }: { params: Promise<{ key: string }> }) {
  const { key } = await params;
  if (!isDemoKey(key) || !demoSessionValid((await cookies()).get(DEMO_COOKIE)?.value)) notFound();
  return <DemoView linkKey={key} site={DEMO_SITE} />;
}
