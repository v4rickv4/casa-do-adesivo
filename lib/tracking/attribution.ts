import {
  TRACKING_PARAM_ALLOWLIST,
  trackingConfig,
} from "@/config/tracking.config";
import type {
  AcquisitionChannel,
  AttributionSnapshot,
  TouchAttribution,
  TrackingParams,
} from "@/types/tracking";

const ALLOWLIST_SET = new Set<string>(TRACKING_PARAM_ALLOWLIST);

const PAID_MEDIUMS = new Set([
  "cpc",
  "ppc",
  "paid",
  "paid_social",
  "paidsocial",
  "paid-social",
  "display",
  "cpm",
  "pmax",
  "ads",
  "social_paid",
]);

const META_SOURCES = new Set(["fb", "ig", "facebook", "instagram", "meta", "meta_ads"]);

export function sanitizeTrackingValue(value: string): string {
  return value
    .replace(/[\u0000-\u001F\u007F<>]/g, "")
    .trim()
    .slice(0, 300);
}

/**
 * Extracts only allowlisted tracking parameters from URLSearchParams or query string.
 * Prevents storing arbitrary URL params that could contain PII.
 */
export function extractAllowedTrackingParams(
  search: string | URLSearchParams,
): TrackingParams {
  const searchParams =
    typeof search === "string" ? new URLSearchParams(search) : search;
  const extracted: TrackingParams = {};

  for (const [rawKey, rawVal] of searchParams.entries()) {
    const key = rawKey.trim().toLowerCase();
    if (!ALLOWLIST_SET.has(key)) continue;
    const cleaned = sanitizeTrackingValue(rawVal);
    if (!cleaned) continue;
    (extracted as Record<string, string>)[key] = cleaned;
  }

  return extracted;
}

/**
 * Normalizes source aliases (e.g., fb -> facebook, ig -> instagram) for reporting
 * without modifying original raw tracking parameters.
 */
export function normalizeSourceForReporting(
  source?: string,
  siteSourceName?: string,
): string | undefined {
  const candidate = (source || siteSourceName || "").trim().toLowerCase();
  if (!candidate) return undefined;
  if (candidate === "fb") return "facebook";
  if (candidate === "ig") return "instagram";
  return candidate;
}

function getHostname(rawUrl: string): string {
  if (!rawUrl) return "";
  try {
    return new URL(rawUrl).hostname.toLowerCase();
  } catch {
    return "";
  }
}

/**
 * Centralized acquisition channel classification.
 * Rules:
 * - GCLID/GBRAID/WBRAID/DCLID or Google paid UTM => Google Ads
 * - Meta Ads requires explicit paid medium OR paid ad/adset identifiers alongside Meta context
 * - FBCLID alone without paid indicators is NOT classified as Meta Ads
 */
export function classifyAcquisitionChannel(
  params: TrackingParams,
  referrer: string,
  currentHost?: string,
): AcquisitionChannel {
  const source = (params.utm_source || "").toLowerCase().trim();
  const medium = (params.utm_medium || "").toLowerCase().trim();
  const siteSource = (params.site_source_name || "").toLowerCase().trim();
  const refHost = getHostname(referrer);
  const isSameHost =
    Boolean(refHost) &&
    Boolean(currentHost) &&
    refHost === currentHost!.toLowerCase();

  // 1. Google Ads
  const hasGoogleClickId = Boolean(
    params.gclid || params.gbraid || params.wbraid || params.dclid,
  );
  const isGooglePaidUtm =
    (source === "google" || source === "google_ads" || source === "adwords") &&
    (PAID_MEDIUMS.has(medium) || Boolean(params.campaign_id));

  if (hasGoogleClickId || isGooglePaidUtm) {
    return "Google Ads";
  }

  // 2. Meta Ads (requires explicit paid signals, never bare fbclid alone)
  const isMetaSource = META_SOURCES.has(source) || META_SOURCES.has(siteSource);
  const hasMetaPaidMedium = PAID_MEDIUMS.has(medium);
  const hasMetaAdIdentifiers = Boolean(
    params.adset_id || params.adset_name || params.ad_id || params.ad_name,
  );

  if (
    (isMetaSource && hasMetaPaidMedium) ||
    (isMetaSource && hasMetaAdIdentifiers) ||
    (Boolean(params.fbclid) && hasMetaPaidMedium) ||
    (Boolean(params.fbclid) && hasMetaAdIdentifiers && Boolean(params.campaign_id || params.campaign_name))
  ) {
    return "Meta Ads";
  }

  // 3. Organic Google
  if (
    (source === "google" && (!medium || medium === "organic")) ||
    (!source && !medium && /(^|\.)google\.[a-z.]+$/.test(refHost))
  ) {
    return "Google Orgânico";
  }

  // 4. Organic Instagram (even if fbclid is present without paid indicators)
  if (
    source === "ig" ||
    source === "instagram" ||
    siteSource === "ig" ||
    refHost.includes("instagram.com")
  ) {
    return "Instagram Orgânico";
  }

  // 5. Organic Facebook (even if fbclid is present without paid indicators)
  if (
    source === "fb" ||
    source === "facebook" ||
    siteSource === "fb" ||
    refHost.includes("facebook.com") ||
    refHost === "fb.com" ||
    refHost === "m.facebook.com"
  ) {
    return "Facebook Orgânico";
  }

  // 6. Other explicit campaigns
  if (params.utm_campaign || (params.utm_source && params.utm_medium && medium !== "referral")) {
    return "Outras campanhas";
  }

  // 7. Referral
  if (
    medium === "referral" ||
    Boolean(params.utm_source) ||
    (Boolean(refHost) && !isSameHost)
  ) {
    return "Indicação / Referral";
  }

  // 8. Direct or unidentified
  return "Acesso direto ou sem origem identificada";
}

export function hasIdentifiableOrigin(touch: TouchAttribution): boolean {
  const hasParams = Object.keys(touch.params).length > 0;
  return (
    hasParams ||
    touch.channel !== "Acesso direto ou sem origem identificada"
  );
}

export function isWithinAttributionWindow(
  capturedAtIso: string,
  windowDays: number,
  nowMs = Date.now(),
): boolean {
  const capturedMs = Date.parse(capturedAtIso);
  if (!Number.isFinite(capturedMs)) return false;
  const maxAgeMs = windowDays * 24 * 60 * 60 * 1000;
  return nowMs - capturedMs <= maxAgeMs;
}

export interface StoredAttributionState {
  firstTouch: TouchAttribution | null;
  lastNonDirectTouch: TouchAttribution | null;
  attributionWindowDays: number;
}

/**
 * Pure attribution merge function (testable without browser globals).
 * Preserves valid firstTouch within window, never overwrites lastNonDirectTouch with direct traffic,
 * and updates lastNonDirectTouch only when a new identifiable origin arrives.
 */
export function mergeAttributionState(
  previous: StoredAttributionState | null,
  currentTouch: TouchAttribution,
  conversionPage: string,
  windowDays = trackingConfig.attributionWindowDays,
  nowIso = new Date().toISOString(),
): { nextStored: StoredAttributionState; snapshot: AttributionSnapshot } {
  const nowMs = Date.parse(nowIso) || Date.now();

  const validPrevFirst =
    previous?.firstTouch &&
    isWithinAttributionWindow(previous.firstTouch.capturedAt, windowDays, nowMs)
      ? previous.firstTouch
      : null;

  const validPrevLastNonDirect =
    previous?.lastNonDirectTouch &&
    isWithinAttributionWindow(
      previous.lastNonDirectTouch.capturedAt,
      windowDays,
      nowMs,
    )
      ? previous.lastNonDirectTouch
      : null;

  const currentIsIdentifiable = hasIdentifiableOrigin(currentTouch);

  const firstTouch =
    validPrevFirst ?? (currentIsIdentifiable ? currentTouch : currentTouch);

  let lastNonDirectTouch = validPrevLastNonDirect;
  if (currentIsIdentifiable) {
    // Do not overwrite an existing non-direct campaign just because user reloaded
    // the exact same landing URL without new identifiable changes; update when new identifiable params/source exist
    const sameParams =
      validPrevLastNonDirect &&
      JSON.stringify(validPrevLastNonDirect.params) ===
        JSON.stringify(currentTouch.params) &&
      validPrevLastNonDirect.channel === currentTouch.channel;

    lastNonDirectTouch = sameParams
      ? validPrevLastNonDirect
      : currentTouch;
  }

  const effectiveTouch = lastNonDirectTouch ?? firstTouch ?? currentTouch;

  const nextStored: StoredAttributionState = {
    firstTouch,
    lastNonDirectTouch,
    attributionWindowDays: windowDays,
  };

  const snapshot: AttributionSnapshot = {
    firstTouch,
    lastNonDirectTouch,
    currentTouch,
    conversionPage,
    conversionAt: nowIso,
    effectiveChannel: effectiveTouch.channel,
    effectiveParams: effectiveTouch.params,
    attributionWindowDays: windowDays,
  };

  return { nextStored, snapshot };
}

/**
 * Browser-side helper to capture, persist (respecting consent), and return AttributionSnapshot.
 */
export function captureBrowserAttribution(options: {
  allowPersistentStorage: boolean;
  windowDays?: number;
}): AttributionSnapshot {
  const windowDays =
    options.windowDays ?? trackingConfig.attributionWindowDays;

  if (typeof window === "undefined") {
    const now = new Date().toISOString();
    const emptyTouch: TouchAttribution = {
      params: {},
      landingPage: "",
      referrer: "",
      capturedAt: now,
      channel: "Acesso direto ou sem origem identificada",
    };
    return {
      firstTouch: emptyTouch,
      lastNonDirectTouch: null,
      currentTouch: emptyTouch,
      conversionPage: "",
      conversionAt: now,
      effectiveChannel: emptyTouch.channel,
      effectiveParams: {},
      attributionWindowDays: windowDays,
    };
  }

  const nowIso = new Date().toISOString();
  const params = extractAllowedTrackingParams(window.location.search);
  const referrer = sanitizeTrackingValue(document.referrer || "");
  const landingPage = `${window.location.origin}${window.location.pathname}`;
  const conversionPage = window.location.href.split("#")[0] || landingPage;
  const channel = classifyAcquisitionChannel(
    params,
    referrer,
    window.location.hostname,
  );
  const normalizedSource = normalizeSourceForReporting(
    params.utm_source,
    params.site_source_name,
  );

  const currentTouch: TouchAttribution = {
    params,
    landingPage,
    referrer,
    capturedAt: nowIso,
    channel,
    ...(normalizedSource ? { normalizedSource } : {}),
  };

  let previous: StoredAttributionState | null = null;
  try {
    const sessionRaw = window.sessionStorage.getItem(
      trackingConfig.storageKeys.attribution,
    );
    const localRaw = options.allowPersistentStorage
      ? window.localStorage.getItem(trackingConfig.storageKeys.attribution)
      : null;
    const raw = localRaw || sessionRaw;
    if (raw) {
      previous = JSON.parse(raw) as StoredAttributionState;
    }
  } catch {
    previous = null;
  }

  const { nextStored, snapshot } = mergeAttributionState(
    previous,
    currentTouch,
    conversionPage,
    windowDays,
    nowIso,
  );

  try {
    window.sessionStorage.setItem(
      trackingConfig.storageKeys.attribution,
      JSON.stringify(nextStored),
    );
    if (options.allowPersistentStorage) {
      window.localStorage.setItem(
        trackingConfig.storageKeys.attribution,
        JSON.stringify(nextStored),
      );
    } else {
      window.localStorage.removeItem(trackingConfig.storageKeys.attribution);
    }
  } catch {
    // ignore storage errors
  }

  return snapshot;
}
