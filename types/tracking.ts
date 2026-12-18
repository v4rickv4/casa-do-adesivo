export type AcquisitionChannel =
  | "Google Ads"
  | "Meta Ads"
  | "Google Orgânico"
  | "Instagram Orgânico"
  | "Facebook Orgânico"
  | "Indicação / Referral"
  | "Acesso direto ou sem origem identificada"
  | "Outras campanhas";

export interface TrackingParams {
  // Standard UTMs
  utm_source?: string;
  utm_medium?: string;
  utm_campaign?: string;
  utm_content?: string;
  utm_term?: string;
  utm_id?: string;
  utm_source_platform?: string;
  utm_referrer?: string;

  // Google Ads / Analytics
  gclid?: string;
  gbraid?: string;
  wbraid?: string;
  dclid?: string;
  gclientid?: string;
  campaign_id?: string;
  adgroup_id?: string;
  ad_id?: string;
  keyword?: string;
  matchtype?: string;
  network?: string;
  device?: string;

  // Meta Ads
  fbclid?: string;
  campaign_name?: string;
  adset_id?: string;
  adset_name?: string;
  ad_name?: string;
  creative_id?: string;
  placement?: string;
  site_source_name?: string;
  meta_ref?: string;
}

export interface TouchAttribution {
  params: TrackingParams;
  landingPage: string;
  referrer: string;
  capturedAt: string;
  channel: AcquisitionChannel;
  normalizedSource?: string;
}

export interface AttributionSnapshot {
  firstTouch: TouchAttribution | null;
  lastNonDirectTouch: TouchAttribution | null;
  currentTouch: TouchAttribution;
  conversionPage: string;
  conversionAt: string;
  effectiveChannel: AcquisitionChannel;
  effectiveParams: TrackingParams;
  attributionWindowDays: number;
}

export type ConsentPreference = "pending" | "accepted" | "rejected";

export interface ConsentState {
  analytics_storage: "granted" | "denied";
  ad_storage: "granted" | "denied";
  ad_user_data: "granted" | "denied";
  ad_personalization: "granted" | "denied";
  preference: ConsentPreference;
  updatedAt: string | null;
}

export type DataLayerEventName =
  | "form_view"
  | "form_start"
  | "form_step_view"
  | "form_step_complete"
  | "form_validation_error"
  | "form_submit_attempt"
  | "form_submit_error"
  | "generate_lead"
  | "thank_you_view"
  | "whatsapp_click";

export interface DataLayerEventPayload {
  event: DataLayerEventName;
  form_id: string;
  form_name: string;
  form_version: string;
  step_number?: number;
  step_name?: string;
  total_steps?: number;
  event_id: string;
  error_count?: number;
  acquisition_channel?: AcquisitionChannel;
  [key: string]: unknown;
}
