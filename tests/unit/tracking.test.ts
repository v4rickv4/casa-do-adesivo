import { beforeEach, describe, expect, it } from "vitest";
import {
  classifyAcquisitionChannel,
  extractAllowedTrackingParams,
  mergeAttributionState,
  normalizeSourceForReporting,
} from "@/lib/tracking/attribution";
import { buildConsentState } from "@/lib/tracking/consent";
import {
  fireGenerateLeadOnce,
  fireThankYouViewOnce,
  pushDataLayerEvent,
} from "@/lib/tracking/datalayer";
import type { TouchAttribution } from "@/types/tracking";

describe("Tracking, Attribution, Consent, and DataLayer", () => {
  beforeEach(() => {
    window.sessionStorage.clear();
    window.localStorage.clear();
    window.dataLayer = [];
  });

  it("extracts allowlisted UTMs, GCLID, and FBCLID while ignoring arbitrary/PII params", () => {
    const params = extractAllowedTrackingParams(
      "?utm_source=google&utm_medium=cpc&utm_campaign=frota&gclid=abc123&fbclid=fb999&email=leak@test.com&cpf=123",
    );
    expect(params).toEqual({
      utm_source: "google",
      utm_medium: "cpc",
      utm_campaign: "frota",
      gclid: "abc123",
      fbclid: "fb999",
    });
    expect((params as Record<string, unknown>).email).toBeUndefined();
    expect((params as Record<string, unknown>).cpf).toBeUndefined();
  });

  it("classifies GCLID as Google Ads and does NOT classify bare FBCLID as Meta Ads", () => {
    expect(
      classifyAcquisitionChannel({ gclid: "TeStGcLiD" }, ""),
    ).toBe("Google Ads");

    // FBCLID from Instagram organic referral without paid indicators => Instagram Orgânico (NOT Meta Ads)
    expect(
      classifyAcquisitionChannel(
        { fbclid: "IwAR123" },
        "https://l.instagram.com/",
      ),
    ).toBe("Instagram Orgânico");

    // FBCLID alone with no referrer or paid medium => Acesso direto ou sem origem identificada
    expect(
      classifyAcquisitionChannel({ fbclid: "IwAR123" }, ""),
    ).toBe("Acesso direto ou sem origem identificada");

    // Explicit Meta paid indicators => Meta Ads
    expect(
      classifyAcquisitionChannel(
        {
          utm_source: "ig",
          utm_medium: "paid_social",
          utm_campaign: "Envelopamento_2026",
          fbclid: "IwAR123",
        },
        "",
      ),
    ).toBe("Meta Ads");

    expect(normalizeSourceForReporting("ig", "ig")).toBe("instagram");
    expect(normalizeSourceForReporting("fb", "fb")).toBe("facebook");
  });

  it("preserves firstTouch and does not overwrite lastNonDirectTouch with direct traffic", () => {
    const googleTouch: TouchAttribution = {
      params: { utm_source: "google", utm_medium: "cpc", gclid: "g1" },
      landingPage: "https://site.com/",
      referrer: "https://google.com/",
      capturedAt: "2026-12-10T10:00:00.000Z",
      channel: "Google Ads",
    };

    const step1 = mergeAttributionState(
      null,
      googleTouch,
      "https://site.com/",
      30,
      "2026-12-10T10:00:00.000Z",
    );

    const directVisit: TouchAttribution = {
      params: {},
      landingPage: "https://site.com/",
      referrer: "",
      capturedAt: "2026-12-12T10:00:00.000Z",
      channel: "Acesso direto ou sem origem identificada",
    };

    const step2 = mergeAttributionState(
      step1.nextStored,
      directVisit,
      "https://site.com/",
      30,
      "2026-12-12T10:00:00.000Z",
    );

    expect(step2.snapshot.firstTouch?.channel).toBe("Google Ads");
    expect(step2.snapshot.lastNonDirectTouch?.channel).toBe("Google Ads");
    expect(step2.snapshot.effectiveChannel).toBe("Google Ads");
    expect(step2.snapshot.effectiveParams.gclid).toBe("g1");

    // Subsequent identifiable Meta Ads click updates lastNonDirectTouch while keeping firstTouch
    const metaTouch: TouchAttribution = {
      params: { utm_source: "fb", utm_medium: "paid_social", utm_campaign: "Remarketing" },
      landingPage: "https://site.com/",
      referrer: "https://facebook.com/",
      capturedAt: "2026-12-14T10:00:00.000Z",
      channel: "Meta Ads",
    };

    const step3 = mergeAttributionState(
      step2.nextStored,
      metaTouch,
      "https://site.com/",
      30,
      "2026-12-14T10:00:00.000Z",
    );

    expect(step3.snapshot.firstTouch?.channel).toBe("Google Ads");
    expect(step3.snapshot.lastNonDirectTouch?.channel).toBe("Meta Ads");
    expect(step3.snapshot.effectiveChannel).toBe("Meta Ads");
  });

  it("builds Consent Mode v2 state correctly for accepted and rejected preferences", () => {
    const rejected = buildConsentState("rejected");
    expect(rejected.analytics_storage).toBe("denied");
    expect(rejected.ad_storage).toBe("denied");
    expect(rejected.ad_user_data).toBe("denied");
    expect(rejected.ad_personalization).toBe("denied");

    const accepted = buildConsentState("accepted");
    expect(accepted.analytics_storage).toBe("granted");
    expect(accepted.ad_storage).toBe("granted");
  });

  it("fires generate_lead and thank_you_view at most once per submissionId", () => {
    const first = fireGenerateLeadOnce({
      submissionId: "sub_12345678",
      eventId: "evt_12345678",
      acquisitionChannel: "Google Ads",
    });
    const second = fireGenerateLeadOnce({
      submissionId: "sub_12345678",
      eventId: "evt_12345678",
      acquisitionChannel: "Google Ads",
    });
    expect(first).toBe(true);
    expect(second).toBe(false);

    const ty1 = fireThankYouViewOnce({
      submissionId: "sub_12345678",
      eventId: "evt_12345678",
    });
    const ty2 = fireThankYouViewOnce({
      submissionId: "sub_12345678",
      eventId: "evt_12345678",
    });
    expect(ty1).toBe(true);
    expect(ty2).toBe(false);

    const events = (window.dataLayer ?? []).map((item) => item.event);
    expect(events).toEqual(["generate_lead", "thank_you_view"]);
  });

  it("dispatches all form lifecycle events with required metadata and no PII", () => {
    const lifecycle = [
      "form_view",
      "form_start",
      "form_step_view",
      "form_step_complete",
      "form_validation_error",
      "form_submit_attempt",
      "form_submit_error",
      "whatsapp_click",
    ] as const;

    for (const eventName of lifecycle) {
      pushDataLayerEvent({
        event: eventName,
        eventId: "evt_lifecycle_01",
        stepNumber: 1,
        stepName: "Seus dados",
      });
    }

    const pushed = window.dataLayer ?? [];
    expect(pushed).toHaveLength(lifecycle.length);
    for (const item of pushed) {
      expect(item.form_id).toBe("casa-do-adesivo-qualificacao");
      expect(item.form_version).toBe("1.0.0");
      expect(item.total_steps).toBe(5);
      expect(item.event_id).toBe("evt_lifecycle_01");
    }
  });
});
