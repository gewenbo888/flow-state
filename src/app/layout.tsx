import type { Metadata } from "next";
import "./globals.css";
import Script from "next/script";

const TITLE_EN = "Flow · The State Where Action and Awareness Become One";
const TITLE_ZH = "心流 · 当行动与意识融为一体";
const DESC =
  "A cinematic, bilingual exploration of flow state (心流) — the psychology, neuroscience, and philosophy of total immersion. What flow is, why we lose it, how the brain enters it, how time dissolves, how the self collapses, and whether humans and AI might one day share a single current. Includes a live breathing focus chamber.";

export const metadata: Metadata = {
  metadataBase: new URL("https://flow-state.psyverse.fun"),
  title: `${TITLE_EN} | ${TITLE_ZH}`,
  description: DESC,
  keywords: [
    "flow state", "flow", "心流", "Csikszentmihalyi", "deep work", "the zone", "immersion",
    "attention", "focus", "concentration", "transient hypofrontality", "dopamine", "alpha waves",
    "theta waves", "brainwaves", "neuroscience of flow", "time distortion", "ego dissolution",
    "self-transcendence", "meditation", "mindfulness", "peak performance", "creativity", "autotelic",
    "psychic entropy", "negentropy", "flow and AI", "collective consciousness", "consciousness",
    "专注", "深度工作", "化境", "沉浸", "注意力", "冥想", "心理学", "神经科学", "意识", "超越",
  ],
  authors: [{ name: "Gewenbo", url: "https://psyverse.fun" }],
  alternates: { canonical: "/", languages: { en: "/", "zh-CN": "/", "x-default": "/" } },
  openGraph: {
    images: [{ url: "/opengraph-image.png", width: 1200, height: 630, alt: "Flow · 心流 — When action and awareness become one" }],
    title: TITLE_EN,
    description:
      "Flow is not productivity — it is transcendence. A bilingual, cinematic temple of the flow state: neuroscience, time distortion, ego dissolution, entropy, AI, and a breathing chamber to enter it.",
    url: "https://flow-state.psyverse.fun/",
    siteName: "Psyverse",
    type: "website",
    locale: "en_US",
    alternateLocale: ["zh_CN"],
  },
  twitter: {
    images: ["/twitter-image.png"],
    card: "summary_large_image",
    title: TITLE_EN,
    description: "When action and awareness become one. A bilingual, cinematic exploration of flow state — and a chamber to enter it. 心流。",
  },
  robots: { index: true, follow: true },
  other: { "theme-color": "#04060c" },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link
          href="https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@400;500;600;700&family=Sora:wght@300;400;500;600&family=JetBrains+Mono:wght@300;400;500&family=Noto+Sans+SC:wght@400;500;700&display=swap"
          rel="stylesheet"
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@type": "WebSite",
              name: TITLE_EN,
              alternateName: TITLE_ZH,
              description: DESC,
              url: "https://flow-state.psyverse.fun/",
              inLanguage: ["en", "zh-CN"],
              author: { "@type": "Person", name: "Gewenbo", url: "https://psyverse.fun/" },
              publisher: { "@type": "Organization", name: "Psyverse", url: "https://psyverse.fun/" },
            }),
          }}
        />
      </head>
      <body className="bg-void-950 text-ghost-100 antialiased">
        {children}
        <Script src="https://analytics-dashboard-two-blue.vercel.app/tracker.js" strategy="afterInteractive" />
      </body>
    </html>
  );
}
