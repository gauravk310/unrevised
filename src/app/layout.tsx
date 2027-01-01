import type { Metadata, Viewport } from "next";
import { Fraunces, Outfit } from "next/font/google";
import "./globals.css";

const fraunces = Fraunces({
  subsets: ["latin"],
  variable: "--font-fraunces",
  weight: ["500", "600"],
  display: "swap",
});

const outfit = Outfit({
  subsets: ["latin"],
  variable: "--font-outfit",
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "Unprompted — speaking practice",
  description:
    "Spin a thoughtful topic and speak — Off the Cuff or Deep Research practice for thinking on your feet.",
  icons: {
    icon: "/favicon.svg",
  },
  openGraph: {
    title: "Unprompted — speaking practice",
    description:
      "Spin a thoughtful topic and speak — Off the Cuff or Deep Research practice for thinking on your feet.",
    url: "https://unprompted.cool/",
    siteName: "Unprompted",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Unprompted — speaking practice",
    description:
      "Spin a thoughtful topic and speak — Off the Cuff or Deep Research practice for thinking on your feet.",
  },
};

export const viewport: Viewport = {
  themeColor: "#121816",
  colorScheme: "dark",
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${fraunces.variable} ${outfit.variable}`}>
      <head>
        <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,500;9..144,600&family=Outfit:wght@400;500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
