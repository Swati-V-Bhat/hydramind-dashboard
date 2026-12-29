import type { Metadata } from "next";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { demoAuthorized, isDemoKey } from "@/lib/demoAuth";
import { DEMO_DEVICE } from "@/lib/demo";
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
  if (!isDemoKey(key) || !demoAuthorized((await headers()).get("authorization"))) notFound();
  return <DemoView linkKey={key} device={DEMO_DEVICE} />;
}
