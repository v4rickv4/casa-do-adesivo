import type { KommoTrackingFieldDescriptor } from "@/types/kommo";

export const RECOMMENDED_TAGS = {
  base: ["Casa do Adesivo", "Formulário de Qualificação"],
  googleAds: "Google Ads",
  metaAds: "Meta Ads",
  organic: "Origem orgânica",
  urgent: "Projeto urgente",
} as const;

/**
 * Existing Kommo custom field "Origem" (select) — validated via GET /api/v4/leads/custom_fields/498284.
 * Never confuse with Kommo's native source_id.
 */
export const KOMMO_ORIGEM_FIELD = {
  fieldId: 498284,
  name: "Origem",
  type: "select" as const,
  enums: {
    googleAds: 368702,
    metaAds: 368704,
    indicacao: 368706,
    organico: 368708,
    prospeccao: 368710,
    carteira: 499138,
  },
} as const;

/**
 * Verified native tracking_data field IDs and codes from the real Kommo account (emfocoprint).
 */
export const KOMMO_REAL_TRACKING_FIELDS: KommoTrackingFieldDescriptor[] = [
  { id: 495684, name: "utm_source", code: "UTM_SOURCE", type: "tracking_data" },
  { id: 495680, name: "utm_medium", code: "UTM_MEDIUM", type: "tracking_data" },
  { id: 495682, name: "utm_campaign", code: "UTM_CAMPAIGN", type: "tracking_data" },
  { id: 495678, name: "utm_content", code: "UTM_CONTENT", type: "tracking_data" },
  { id: 495686, name: "utm_term", code: "UTM_TERM", type: "tracking_data" },
  { id: 495688, name: "utm_referrer", code: "UTM_REFERRER", type: "tracking_data" },
  { id: 495690, name: "referrer", code: "REFERRER", type: "tracking_data" },
  { id: 495692, name: "gclientid", code: "GCLIENTID", type: "tracking_data" },
  { id: 495694, name: "gclid", code: "GCLID", type: "tracking_data" },
  { id: 495696, name: "fbclid", code: "FBCLID", type: "tracking_data" },
  { id: 798348, name: "Meta Ads ID do anúncio", code: "META_AD_ID", type: "tracking_data" },
  { id: 798350, name: "Meta Ads ID do conjunto de anúncios", code: "META_ADSET_ID", type: "tracking_data" },
  { id: 798352, name: "Meta Ads ID da campanha", code: "META_CAMPAIGN_ID", type: "tracking_data" },
  { id: 798354, name: "Meta Ads ID do criativo", code: "META_CREATIVE_ID", type: "tracking_data" },
  { id: 798356, name: "Meta Ads fonte", code: "META_SOURCE", type: "tracking_data" },
  { id: 798358, name: "Meta Ads ref", code: "META_REF", type: "tracking_data" },
];

/**
 * Optional single technical control field ID for storing submission_id on the lead,
 * used ONLY if an existing technical field is explicitly authorized via env var.
 */
export function getOptionalSubmissionFieldId(
  rawValue: string | undefined = process.env.KOMMO_SUBMISSION_FIELD_ID,
): number | undefined {
  const parsed = Number(rawValue?.trim() || "");
  return Number.isFinite(parsed) && parsed > 0 ? parsed : undefined;
}
