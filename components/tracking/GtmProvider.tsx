"use client";

import Script from "next/script";
import { useEffect } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { captureBrowserAttribution } from "@/lib/tracking/attribution";
import { readStoredConsent } from "@/lib/tracking/consent";

interface GtmProviderProps {
  gtmId: string;
}

export function GtmProvider({ gtmId }: GtmProviderProps) {
  const pathname = usePathname();
  const searchParams = useSearchParams();

  useEffect(() => {
    const consent = readStoredConsent();
    const allowPersistentStorage =
      consent.analytics_storage === "granted" ||
      consent.ad_storage === "granted";

    // Initialize Google Consent Mode v2 defaults before GTM tags evaluate
    window.dataLayer = window.dataLayer || [];
    if (typeof window.gtag !== "function") {
      window.gtag = function gtag(...args: unknown[]) {
        window.dataLayer!.push(args as unknown as Record<string, unknown>);
      };
    }

    window.gtag("consent", "default", {
      analytics_storage: consent.analytics_storage,
      ad_storage: consent.ad_storage,
      ad_user_data: consent.ad_user_data,
      ad_personalization: consent.ad_personalization,
      wait_for_update: 500,
    });

    captureBrowserAttribution({ allowPersistentStorage });
  }, [pathname, searchParams]);

  if (!gtmId) {
    return null;
  }

  const safeGtmId = gtmId.replace(/[^A-Za-z0-9_-]/g, "");
  if (!safeGtmId) return null;

  return (
    <Script
      id="gtm-loader"
      strategy="afterInteractive"
      dangerouslySetInnerHTML={{
        __html: `(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':
new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],
j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src=
'https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);
})(window,document,'script','dataLayer','${safeGtmId}');`,
      }}
    />
  );
}
