import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { deviceForKey } from "@/lib/live";
import LiveView from "./LiveView";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Live readings · HydraMind",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

export default async function LivePage({ params }: { params: Promise<{ key: string }> }) {
  const { key } = await params;
  const device = deviceForKey(key);
  if (!device) notFound();
  return <LiveView linkKey={key} device={device} />;
}
