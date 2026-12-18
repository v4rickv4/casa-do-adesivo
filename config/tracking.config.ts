export const TRACKING_PARAM_ALLOWLIST = [
  // Standard UTMs
  "utm_source",
  "utm_medium",
  "utm_campaign",
  "utm_content",
  "utm_term",
  "utm_id",
  "utm_source_platform",
  "utm_referrer",

  // Google Ads / Analytics
  "gclid",
  "gbraid",
  "wbraid",
  "dclid",
  "gclientid",
  "campaign_id",
  "adgroup_id",
  "ad_id",
  "keyword",
  "matchtype",
  "network",
  "device",

  // Meta Ads
  "fbclid",
  "campaign_name",
  "adset_id",
  "adset_name",
  "ad_name",
  "creative_id",
  "placement",
  "site_source_name",
  "meta_ref",
] as const;

export const trackingConfig = {
  gtmId: process.env.NEXT_PUBLIC_GTM_ID?.trim() || "",
  attributionWindowDays: (() => {
    const parsed = Number(
      process.env.NEXT_PUBLIC_ATTRIBUTION_WINDOW_DAYS || "30",
    );
    return Number.isFinite(parsed) && parsed > 0 && parsed <= 365 ? parsed : 30;
  })(),
  storageKeys: {
    attribution: "cda_attribution_v1",
    consent: "cda_consent_v1",
    conversionGuardPrefix: "cda_conv_sent_",
    thankYouGuardPrefix: "cda_ty_view_",
  },
} as const;
