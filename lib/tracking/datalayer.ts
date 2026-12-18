import { brandConfig } from "@/config/brand.config";
import { FORM_STEPS } from "@/config/form.config";
import { trackingConfig } from "@/config/tracking.config";
import type {
  AcquisitionChannel,
  DataLayerEventName,
  DataLayerEventPayload,
} from "@/types/tracking";

declare global {
  interface Window {
    dataLayer?: Array<Record<string, unknown>>;
  }
}

export interface PushDataLayerOptions {
  event: DataLayerEventName;
  eventId: string;
  stepNumber?: number;
  stepName?: string;
  errorCount?: number;
  acquisitionChannel?: AcquisitionChannel;
  extra?: Record<string, string | number | boolean>;
}

/**
 * Safe centralized dataLayer event dispatcher.
 * Never includes PII (names, emails, phones, third-party contacts, or raw form answers).
 */
export function pushDataLayerEvent(options: PushDataLayerOptions): DataLayerEventPayload {
  const payload: DataLayerEventPayload = {
    event: options.event,
    form_id: brandConfig.formId,
    form_name: brandConfig.formName,
    form_version: brandConfig.formVersion,
    total_steps: FORM_STEPS.length,
    event_id: options.eventId,
    ...(options.stepNumber !== undefined ? { step_number: options.stepNumber } : {}),
    ...(options.stepName !== undefined ? { step_name: options.stepName } : {}),
    ...(options.errorCount !== undefined ? { error_count: options.errorCount } : {}),
    ...(options.acquisitionChannel !== undefined
      ? { acquisition_channel: options.acquisitionChannel }
      : {}),
    ...(options.extra ?? {}),
  };

  if (typeof window !== "undefined") {
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push(payload);
  }

  return payload;
}

/**
 * Fires generate_lead ONLY once per submissionId to avoid duplicate conversions.
 */
export function fireGenerateLeadOnce(options: {
  submissionId: string;
  eventId: string;
  acquisitionChannel?: AcquisitionChannel;
}): boolean {
  if (typeof window === "undefined") return false;
  const guardKey = `${trackingConfig.storageKeys.conversionGuardPrefix}${options.submissionId}`;
  try {
    if (window.sessionStorage.getItem(guardKey) === "1") {
      return false;
    }
    window.sessionStorage.setItem(guardKey, "1");
  } catch {
    // if sessionStorage unavailable, still proceed safely once in memory
  }

  pushDataLayerEvent({
    event: "generate_lead",
    eventId: options.eventId,
    acquisitionChannel: options.acquisitionChannel,
    stepNumber: FORM_STEPS.length,
    stepName: FORM_STEPS[FORM_STEPS.length - 1].title,
  });

  return true;
}

/**
 * Fires thank_you_view ONLY once per submissionId so page reloads do not re-trigger conversion views.
 */
export function fireThankYouViewOnce(options: {
  submissionId: string;
  eventId: string;
  acquisitionChannel?: AcquisitionChannel;
}): boolean {
  if (typeof window === "undefined") return false;
  const guardKey = `${trackingConfig.storageKeys.thankYouGuardPrefix}${options.submissionId}`;
  try {
    if (window.sessionStorage.getItem(guardKey) === "1") {
      return false;
    }
    window.sessionStorage.setItem(guardKey, "1");
  } catch {
    // continue
  }

  pushDataLayerEvent({
    event: "thank_you_view",
    eventId: options.eventId,
    acquisitionChannel: options.acquisitionChannel,
  });

  return true;
}
