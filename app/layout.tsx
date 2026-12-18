import type { Metadata } from "next";
import { Inter, Montserrat } from "next/font/google";
import { Suspense } from "react";
import { brandConfig } from "@/config/brand.config";
import { trackingConfig } from "@/config/tracking.config";
import { GtmProvider } from "@/components/tracking/GtmProvider";
import { CookieConsentBanner } from "@/components/privacy/CookieConsentBanner";
import "./globals.css";

const montserrat = Montserrat({
  variable: "--font-montserrat",
  subsets: ["latin"],
  weight: ["500", "600", "700", "800"],
  display: "swap",
});

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

export const metadata: Metadata = {
  title: `${brandConfig.brandName} | Qualificação de Projeto`,
  description: brandConfig.hero.description,
  robots: {
    index: true,
    follow: true,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const gtmId = trackingConfig.gtmId;

  return (
    <html
      lang="pt-BR"
      data-scroll-behavior="smooth"
      className={`${montserrat.variable} ${inter.variable} h-full`}
    >
      <body className="min-h-full flex flex-col bg-[#111111] text-[#111111] antialiased selection:bg-[#111111] selection:text-white">
        {gtmId ? (
          <noscript>
            <iframe
              src={`https://www.googletagmanager.com/ns.html?id=${encodeURIComponent(gtmId)}`}
              height="0"
              width="0"
              style={{ display: "none", visibility: "hidden" }}
              title="Google Tag Manager"
            />
          </noscript>
        ) : null}

        <Suspense fallback={null}>
          <GtmProvider gtmId={gtmId} />
        </Suspense>

        <div className="flex-1 flex flex-col">{children}</div>

        <CookieConsentBanner />
      </body>
    </html>
  );
}
