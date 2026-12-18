import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque, Caveat, DM_Mono, Fraunces } from "next/font/google";
import "./globals.css";

const fraunces = Fraunces({ subsets: ["latin"], variable: "--font-fraunces" });
const body = Bricolage_Grotesque({ subsets: ["latin"], variable: "--font-body" });
const mono = DM_Mono({ subsets: ["latin"], weight: ["400", "500"], variable: "--font-mono" });
const note = Caveat({ subsets: ["latin"], variable: "--font-note" });

const giftLinkBase = process.env.GIFT_LINK_BASE_URL;

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#140e18",
};

export const metadata: Metadata = {
  ...(giftLinkBase ? { metadataBase: new URL(giftLinkBase) } : {}),
  title: "Plot Twist",
  description: "The last-minute gift card that doesn't feel last-minute.",
  openGraph: {
    title: "Plot Twist",
    description: "Send a mystery gift card by text. They scratch the foil on their phone to reveal the brand.",
    siteName: "Plot Twist",
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${fraunces.variable} ${body.variable} ${mono.variable} ${note.variable}`}>
      <body>{children}</body>
    </html>
  );
}
