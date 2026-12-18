import {
  KOMMO_ORIGEM_FIELD,
  KOMMO_REAL_TRACKING_FIELDS,
  RECOMMENDED_TAGS,
} from "@/config/kommo-fields.config";
import type { LeadSubmissionPayload } from "@/types/form";
import type {
  KommoCustomFieldValuePayload,
  KommoTrackingFieldDescriptor,
} from "@/types/kommo";
import type { AttributionSnapshot } from "@/types/tracking";

export function formatLeadTitle(fullName: string, services: string[]): string {
  const cleanName = fullName.trim() || "Cliente";
  if (services.length === 0) {
    return `${cleanName} | Projeto de Comunicação Visual`;
  }
  if (services.length === 1) {
    return `${cleanName} | ${services[0]}`;
  }
  if (services.length === 2) {
    return `${cleanName} | ${services[0]} e ${services[1]}`;
  }
  return `${cleanName} | ${services[0]} (+${services.length - 1} serviços)`;
}

export function buildLeadTags(
  payload: LeadSubmissionPayload,
): Array<{ name: string }> {
  const tags = new Set<string>(RECOMMENDED_TAGS.base);
  const channel = payload.tracking.effectiveChannel;

  if (channel === "Google Ads") {
    tags.add(RECOMMENDED_TAGS.googleAds);
  } else if (channel === "Meta Ads") {
    tags.add(RECOMMENDED_TAGS.metaAds);
  } else if (
    channel === "Google Orgânico" ||
    channel === "Instagram Orgânico" ||
    channel === "Facebook Orgânico"
  ) {
    tags.add(RECOMMENDED_TAGS.organic);
  }

  if (payload.form.desiredDeadline === "Urgente — até 7 dias") {
    tags.add(RECOMMENDED_TAGS.urgent);
  }

  return Array.from(tags).map((name) => ({ name }));
}

export function resolveEffectiveAvailability(
  surfaceTypes: string[],
  vehicleAvailability: string,
): string {
  const vehicleSet = new Set([
    "Carro",
    "Utilitário / Van",
    "Caminhão / Baú",
    "Moto",
    "Ônibus / Micro-ônibus",
  ]);
  const hasVehicle = surfaceTypes.some((s) => vehicleSet.has(s));
  if (!hasVehicle) {
    return "Não se aplica";
  }
  return vehicleAvailability || "Não informado";
}

function isMetaContext(tracking: AttributionSnapshot): boolean {
  const params = tracking.effectiveParams;
  const source = (params.utm_source || "").toLowerCase();
  const siteSource = (params.site_source_name || "").toLowerCase();
  return (
    tracking.effectiveChannel === "Meta Ads" ||
    tracking.effectiveChannel === "Instagram Orgânico" ||
    tracking.effectiveChannel === "Facebook Orgânico" ||
    Boolean(params.fbclid) ||
    Boolean(params.adset_id || params.adset_name) ||
    ["fb", "ig", "facebook", "instagram", "meta", "meta_ads"].includes(source) ||
    ["fb", "ig", "facebook", "instagram"].includes(siteSource)
  );
}

/**
 * Centralized classifier for Kommo custom field "Origem" (field_id: 498284, select).
 * Priority 1: Technical tracking (Google Ads, Meta Ads, explicit Prospecção).
 * Priority 2: Client's answer to "Como conheceu a Em Foco?".
 * Never infers Meta Ads from bare FBCLID alone; returns null for "Outro" or unknown origins.
 */
export function classifyKommoOrigemEnumId(
  tracking: AttributionSnapshot,
  howDidYouHear: string,
): number | null {
  const { enums } = KOMMO_ORIGEM_FIELD;
  const p = tracking.effectiveParams;
  const source = (p.utm_source || "").trim().toLowerCase();
  const medium = (p.utm_medium || "").trim().toLowerCase();

  // Priority 1: Technical tracking
  if (tracking.effectiveChannel === "Google Ads") {
    return enums.googleAds;
  }
  if (tracking.effectiveChannel === "Meta Ads") {
    return enums.metaAds;
  }

  const prospeccaoTokens = new Set([
    "prospeccao",
    "prospecção",
    "outbound",
    "sdr",
    "cold_outreach",
  ]);
  if (prospeccaoTokens.has(source) || prospeccaoTokens.has(medium)) {
    return enums.prospeccao;
  }

  // Priority 2: Declared answer ("Como conheceu a Em Foco?")
  switch (howDidYouHear) {
    case "Indicação":
      return enums.indicacao;
    case "Instagram":
    case "Google":
    case "Vi um veículo envelopado por vocês":
      return enums.organico;
    case "Já sou cliente":
      return enums.carteira;
    case "Outro":
      return null;
    default:
      break;
  }

  // Fallback only when technical channel clearly indicates organic search/social
  if (
    tracking.effectiveChannel === "Google Orgânico" ||
    tracking.effectiveChannel === "Instagram Orgânico" ||
    tracking.effectiveChannel === "Facebook Orgânico"
  ) {
    return enums.organico;
  }

  return null;
}

function resolveTrackingFieldValue(
  codeUpper: string,
  tracking: AttributionSnapshot,
): string | undefined {
  const p = tracking.effectiveParams;
  const metaCtx = isMetaContext(tracking);
  const capturedReferrer =
    tracking.firstTouch?.referrer || tracking.currentTouch.referrer || "";

  switch (codeUpper) {
    case "UTM_SOURCE":
      return p.utm_source;
    case "UTM_MEDIUM":
      return p.utm_medium;
    case "UTM_CAMPAIGN":
      return p.utm_campaign;
    case "UTM_CONTENT":
      return p.utm_content;
    case "UTM_TERM":
      return p.utm_term;
    case "UTM_REFERRER":
      return p.utm_referrer;
    case "REFERRER":
      return capturedReferrer || undefined;
    case "GCLIENTID":
      return p.gclientid;
    case "GCLID":
      return p.gclid;
    case "FBCLID":
      return p.fbclid;
    case "META_AD_ID":
      return metaCtx ? p.ad_id : undefined;
    case "META_ADSET_ID":
      return metaCtx ? p.adset_id : undefined;
    case "META_CAMPAIGN_ID":
      return metaCtx ? p.campaign_id : undefined;
    case "META_CREATIVE_ID":
      return metaCtx ? p.creative_id : undefined;
    case "META_SOURCE":
      return metaCtx ? p.site_source_name || p.utm_source : undefined;
    case "META_REF":
      return metaCtx ? p.meta_ref : undefined;
    default: {
      const record = p as Record<string, string | undefined>;
      return record[codeUpper.toLowerCase()];
    }
  }
}

/**
 * Maps ONLY actually captured tracking parameters to Kommo's real native tracking_data field IDs,
 * plus the existing "Origem" select field (498284) and optional technical submission_id field.
 */
export function buildLeadCustomFieldValues(options: {
  payload: LeadSubmissionPayload;
  discoveredTrackingFields?: KommoTrackingFieldDescriptor[];
  optionalSubmissionFieldId?: number;
}): {
  customFieldsValues: KommoCustomFieldValuePayload[];
  mappedCodes: string[];
  origemEnumId: number | null;
} {
  const { payload, discoveredTrackingFields, optionalSubmissionFieldId } = options;

  const fieldsByCode = new Map<string, KommoTrackingFieldDescriptor>();
  for (const field of KOMMO_REAL_TRACKING_FIELDS) {
    fieldsByCode.set(field.code.toUpperCase(), field);
  }
  for (const field of discoveredTrackingFields ?? []) {
    if (!field.code) continue;
    const upper = field.code.toUpperCase();
    if (!fieldsByCode.has(upper)) {
      fieldsByCode.set(upper, field);
    }
  }

  const customFieldsValues: KommoCustomFieldValuePayload[] = [];
  const mappedCodes: string[] = [];

  for (const [upperCode, field] of fieldsByCode.entries()) {
    const rawValue = resolveTrackingFieldValue(upperCode, payload.tracking);
    const trimmed = rawValue?.trim();
    if (!trimmed) continue;

    mappedCodes.push(field.code);
    customFieldsValues.push({
      field_id: field.id,
      values: [{ value: trimmed }],
    });
  }

  const origemEnumId = classifyKommoOrigemEnumId(
    payload.tracking,
    payload.form.howDidYouHear,
  );
  if (origemEnumId !== null) {
    customFieldsValues.push({
      field_id: KOMMO_ORIGEM_FIELD.fieldId,
      values: [{ enum_id: origemEnumId }],
    });
  }

  if (optionalSubmissionFieldId) {
    customFieldsValues.push({
      field_id: optionalSubmissionFieldId,
      values: [{ value: payload.meta.submissionId }],
    });
  }

  return { customFieldsValues, mappedCodes, origemEnumId };
}
