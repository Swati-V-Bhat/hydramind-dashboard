import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL("https://www.hydramind.in"),
  title: "HydraMind · Real-time water quality for sewage treatment plants",
  description:
    "HydraMind continuously monitors pH, turbidity, TDS and dissolved oxygen at sewage treatment plants and shows them on a live dashboard.",
  openGraph: {
    title: "HydraMind",
    description: "Real-time water-quality monitoring for sewage treatment plants.",
    url: "https://www.hydramind.in",
    siteName: "HydraMind",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className={`${geistSans.variable} ${geistMono.variable} antialiased`}>{children}</body>
    </html>
  );
}
