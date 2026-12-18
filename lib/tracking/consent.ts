import { trackingConfig } from "@/config/tracking.config";
import type { ConsentPreference, ConsentState } from "@/types/tracking";

declare global {
  interface Window {
    dataLayer?: Array<Record<string, unknown>>;
    gtag?: (...args: unknown[]) => void;
  }
}

export function getDefaultConsentState(): ConsentState {
  return {
    analytics_storage: "denied",
    ad_storage: "denied",
    ad_user_data: "denied",
    ad_personalization: "denied",
    preference: "pending",
    updatedAt: null,
  };
}

export function readStoredConsent(): ConsentState {
  if (typeof window === "undefined") {
    return getDefaultConsentState();
  }
  try {
    const raw = window.localStorage.getItem(trackingConfig.storageKeys.consent);
    if (!raw) return getDefaultConsentState();
    const parsed = JSON.parse(raw) as Partial<ConsentState>;
    if (
      parsed.preference !== "accepted" &&
      parsed.preference !== "rejected" &&
      parsed.preference !== "pending"
    ) {
      return getDefaultConsentState();
    }
    return {
      analytics_storage:
        parsed.analytics_storage === "granted" ? "granted" : "denied",
      ad_storage: parsed.ad_storage === "granted" ? "granted" : "denied",
      ad_user_data: parsed.ad_user_data === "granted" ? "granted" : "denied",
      ad_personalization:
        parsed.ad_personalization === "granted" ? "granted" : "denied",
      preference: parsed.preference,
      updatedAt: typeof parsed.updatedAt === "string" ? parsed.updatedAt : null,
    };
  } catch {
    return getDefaultConsentState();
  }
}

export function buildConsentState(
  preference: ConsentPreference,
  custom?: { analytics?: boolean; ads?: boolean },
): ConsentState {
  const analyticsGranted =
    custom?.analytics !== undefined
      ? custom.analytics
      : preference === "accepted";
  const adsGranted =
    custom?.ads !== undefined ? custom.ads : preference === "accepted";

  return {
    analytics_storage: analyticsGranted ? "granted" : "denied",
    ad_storage: adsGranted ? "granted" : "denied",
    ad_user_data: adsGranted ? "granted" : "denied",
    ad_personalization: adsGranted ? "granted" : "denied",
    preference,
    updatedAt: new Date().toISOString(),
  };
}

export function pushGoogleConsentUpdate(state: ConsentState): void {
  if (typeof window === "undefined") return;
  window.dataLayer = window.dataLayer || [];
  function gtag(...args: unknown[]) {
    window.dataLayer!.push(args as unknown as Record<string, unknown>);
  }
  const fn = typeof window.gtag === "function" ? window.gtag : gtag;
  fn("consent", "update", {
    analytics_storage: state.analytics_storage,
    ad_storage: state.ad_storage,
    ad_user_data: state.ad_user_data,
    ad_personalization: state.ad_personalization,
  });
  window.dataLayer.push({
    event: "consent_preferences_updated",
    consent_preference: state.preference,
    analytics_storage: state.analytics_storage,
    ad_storage: state.ad_storage,
  });
}

export function persistConsentState(state: ConsentState): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(
      trackingConfig.storageKeys.consent,
      JSON.stringify(state),
    );
  } catch {
    // ignore storage quota errors
  }
  pushGoogleConsentUpdate(state);
}
