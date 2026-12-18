import { describe, expect, it } from "vitest";
import { KOMMO_ORIGEM_FIELD } from "@/config/kommo-fields.config";
import {
  extractTrackingFieldsFromDefinitions,
  findBlockingRequiredLeadFields,
} from "@/lib/kommo/fields";
import {
  buildLeadCustomFieldValues,
  buildLeadTags,
  classifyKommoOrigemEnumId,
  formatLeadTitle,
  resolveEffectiveAvailability,
} from "@/lib/kommo/mapper";
import {
  buildStructuredLeadNote,
  formatSubmittedAtFortaleza,
} from "@/lib/kommo/notes";
import {
  SAMPLE_LEAD_CUSTOM_FIELDS_RESPONSE,
  createSampleSubmissionPayload,
} from "../fixtures";

describe("Kommo Origem Classification, Real Tracking IDs & Simplified Note", () => {
  it("formats lead title for single, dual, and 3+ services", () => {
    expect(formatLeadTitle("João Silva", ["Adesivação de frota"])).toBe(
      "João Silva | Adesivação de frota",
    );
    expect(
      formatLeadTitle("João Silva", [
        "Envelopamento total",
        "Plotagem / impressão em grande formato",
      ]),
    ).toBe(
      "João Silva | Envelopamento total e Plotagem / impressão em grande formato",
    );
    expect(
      formatLeadTitle("João Silva", ["Serviço A", "Serviço B", "Serviço C"]),
    ).toBe("João Silva | Serviço A (+2 serviços)");
  });

  it("prioritizes technical origin over declared answer for Origem (498284)", () => {
    const payload = createSampleSubmissionPayload({
      howDidYouHear: "Indicação", // Declared Indicação, but technical tracking is Google Ads
    });

    expect(
      classifyKommoOrigemEnumId(payload.tracking, payload.form.howDidYouHear),
    ).toBe(KOMMO_ORIGEM_FIELD.enums.googleAds); // 368702

    payload.tracking.effectiveChannel = "Meta Ads";
    expect(
      classifyKommoOrigemEnumId(payload.tracking, "Google"),
    ).toBe(KOMMO_ORIGEM_FIELD.enums.metaAds); // 368704

    payload.tracking.effectiveChannel = "Outras campanhas";
    payload.tracking.effectiveParams = {
      utm_source: "prospeccao",
      utm_medium: "outbound",
    };
    expect(
      classifyKommoOrigemEnumId(payload.tracking, ""),
    ).toBe(KOMMO_ORIGEM_FIELD.enums.prospeccao); // 368710
  });

  it("falls back to declared 'Como conheceu a Em Foco?' when no Priority 1 technical origin exists", () => {
    const payload = createSampleSubmissionPayload();
    payload.tracking.effectiveChannel = "Acesso direto ou sem origem identificada";
    payload.tracking.effectiveParams = {};

    expect(classifyKommoOrigemEnumId(payload.tracking, "Indicação")).toBe(368706);
    expect(classifyKommoOrigemEnumId(payload.tracking, "Instagram")).toBe(368708);
    expect(classifyKommoOrigemEnumId(payload.tracking, "Google")).toBe(368708);
    expect(
      classifyKommoOrigemEnumId(
        payload.tracking,
        "Vi um veículo envelopado por vocês",
      ),
    ).toBe(368708);
    expect(classifyKommoOrigemEnumId(payload.tracking, "Já sou cliente")).toBe(
      499138,
    );
    expect(classifyKommoOrigemEnumId(payload.tracking, "Outro")).toBeNull();
    expect(classifyKommoOrigemEnumId(payload.tracking, "")).toBeNull();
  });

  it("does not classify bare FBCLID as Meta Ads for Origem", () => {
    const payload = createSampleSubmissionPayload({ howDidYouHear: "" });
    payload.tracking.effectiveChannel = "Acesso direto ou sem origem identificada";
    payload.tracking.effectiveParams = { fbclid: "IwAR12345" };

    expect(classifyKommoOrigemEnumId(payload.tracking, "")).toBeNull();
  });

  it("maps captured Google Ads params and Origem (498284) without leaking into META_* fields", () => {
    const payload = createSampleSubmissionPayload();
    payload.tracking.effectiveParams = {
      utm_source: "google",
      utm_medium: "cpc",
      utm_campaign: "frota_2026",
      gclid: "gclid_abc_123",
      campaign_id: "999111",
      ad_id: "888222",
    };

    const { customFieldsValues, mappedCodes, origemEnumId } =
      buildLeadCustomFieldValues({ payload });

    expect(origemEnumId).toBe(368702);
    expect(mappedCodes).toEqual([
      "UTM_SOURCE",
      "UTM_MEDIUM",
      "UTM_CAMPAIGN",
      "REFERRER",
      "GCLID",
    ]);
    expect(customFieldsValues).toEqual([
      { field_id: 495684, values: [{ value: "google" }] },
      { field_id: 495680, values: [{ value: "cpc" }] },
      { field_id: 495682, values: [{ value: "frota_2026" }] },
      { field_id: 495690, values: [{ value: "https://www.google.com/" }] },
      { field_id: 495694, values: [{ value: "gclid_abc_123" }] },
      { field_id: 498284, values: [{ enum_id: 368702 }] },
    ]);

    expect(customFieldsValues.some((f) => f.field_id === 798348)).toBe(false);
    expect(customFieldsValues.some((f) => f.field_id === 798352)).toBe(false);
  });

  it("maps captured Meta Ads params to real META_* field IDs and Origem 368704", () => {
    const payload = createSampleSubmissionPayload();
    payload.tracking.effectiveChannel = "Meta Ads";
    payload.tracking.firstTouch!.referrer = "";
    payload.tracking.currentTouch.referrer = "";
    payload.tracking.effectiveParams = {
      utm_source: "ig",
      utm_medium: "paid_social",
      utm_campaign: "Envelopamento_Meta",
      fbclid: "fbclid_xyz",
      ad_id: "ad_111",
      adset_id: "adset_222",
      campaign_id: "camp_333",
      creative_id: "cre_444",
      site_source_name: "ig",
      meta_ref: "story_01",
    };

    const { customFieldsValues, origemEnumId } = buildLeadCustomFieldValues({
      payload,
    });

    expect(origemEnumId).toBe(368704);
    expect(customFieldsValues).toContainEqual({
      field_id: 498284,
      values: [{ enum_id: 368704 }],
    });
    expect(customFieldsValues).toContainEqual({
      field_id: 495696,
      values: [{ value: "fbclid_xyz" }],
    });
    expect(customFieldsValues).toContainEqual({
      field_id: 798348,
      values: [{ value: "ad_111" }],
    });
    expect(customFieldsValues).toContainEqual({
      field_id: 798350,
      values: [{ value: "adset_222" }],
    });
    expect(customFieldsValues).toContainEqual({
      field_id: 798352,
      values: [{ value: "camp_333" }],
    });
    expect(customFieldsValues).toContainEqual({
      field_id: 798354,
      values: [{ value: "cre_444" }],
    });
    expect(customFieldsValues).toContainEqual({
      field_id: 798356,
      values: [{ value: "ig" }],
    });
    expect(customFieldsValues).toContainEqual({
      field_id: 798358,
      values: [{ value: "story_01" }],
    });
  });

  it("discovers tracking_data fields and detects required CRM fields", () => {
    const discovered = extractTrackingFieldsFromDefinitions([
      ...SAMPLE_LEAD_CUSTOM_FIELDS_RESPONSE,
      { id: 9999, name: "Campo Comercial Qualquer", type: "text", code: null },
    ]);
    expect(discovered).toHaveLength(7);

    const blockers = findBlockingRequiredLeadFields(
      [
        ...SAMPLE_LEAD_CUSTOM_FIELDS_RESPONSE,
        {
          id: 800270,
          name: "Perfil do Cliente",
          type: "select",
          is_required: false,
          required_statuses: [{ pipeline_id: 14788887, status_id: 114280523 }],
        },
      ],
      14788887,
      114280515,
    );

    expect(blockers).toHaveLength(0);
  });

  it("sets vehicle_availability to 'Não se aplica' when no vehicle surface is selected", () => {
    expect(
      resolveEffectiveAvailability(["Fachada / Parede / Vitrine externa"], ""),
    ).toBe("Não se aplica");
  });

  it("builds exact requested base tags plus verified channel and urgency tags", () => {
    const payload = createSampleSubmissionPayload();
    const tags = buildLeadTags(payload).map((t) => t.name);
    expect(tags).toContain("Casa do Adesivo");
    expect(tags).toContain("Formulário de Qualificação");
    expect(tags).toContain("Google Ads");
    expect(tags).toContain("Projeto urgente");
    expect(tags).not.toContain("Meta Ads");
  });

  it("builds simplified note excluding contact/tracking/submission IDs, omitting empty optionals, and formatting America/Fortaleza timestamp", () => {
    const payload = createSampleSubmissionPayload({
      segment: "Outros",
      segmentOther: "Locadora de máquinas",
      services: ["Outro"],
      servicesOther: "Sinalização de segurança NR-26",
      projectDescription: "",
      approverContact: "",
      deadlineDate: "",
      deadlineReason: "",
    });
    // 2026-12-17T18:05:00.000Z => 15:05:00 in America/Fortaleza (UTC-3)
    expect(formatSubmittedAtFortaleza("2026-12-17T18:05:00.000Z")).toBe(
      "17/12/2026, 15:05:00",
    );

    const note = buildStructuredLeadNote(payload);

    // Included blocks
    expect(note).toContain("NOVA QUALIFICAÇÃO — CASA DO ADESIVO");
    expect(note).toContain("PERFIL DO CLIENTE");
    expect(note).toContain("Segmento da empresa: Outros (Locadora de máquinas)");
    expect(note).toContain("NECESSIDADE");
    expect(note).toContain(
      "Serviço solicitado: Outro (Sinalização de segurança NR-26)",
    );
    expect(note).toContain("INVESTIMENTO");
    expect(note).toContain("DECISÃO");
    expect(note).toContain("PRAZO");
    expect(note).toContain("RODAPÉ");
    expect(note).toContain("Autorização de contato: Confirmada");
    expect(note).toContain("Versão do termo de autorização: 2026-12-v1");
    expect(note).toContain(
      "Data e horário do envio: 17/12/2026, 15:05:00 (America/Fortaleza)",
    );

    // Excluded info (contact, tracking, submission IDs)
    expect(note).not.toContain("João Silva");
    expect(note).not.toContain("Logística Rápida Ltda");
    expect(note).not.toContain("99988-7766");
    expect(note).not.toContain("joao@logisticarapida.com.br");
    expect(note).not.toContain("Gerente de Frota");
    expect(note).not.toContain("Como conheceu");
    expect(note).not.toContain("RASTREAMENTO");
    expect(note).not.toContain("utm_source");
    expect(note).not.toContain("gclid_abc_123");
    expect(note).not.toContain("sub_test_12345678");
    expect(note).not.toContain("evt_test_12345678");

    // Omitted empty optional fields
    expect(note).not.toContain("Descrição do projeto:");
    expect(note).not.toContain("Nome e contato do aprovador:");
    expect(note).not.toContain("Data limite:");
    expect(note).not.toContain("Motivação do prazo:");
  });

  it("shows 'Não confirmada' when contactAuthorization is false", () => {
    const payload = createSampleSubmissionPayload({
      contactAuthorization: false,
    });
    const note = buildStructuredLeadNote(payload);
    expect(note).toContain("Autorização de contato: Não confirmada");
  });
});
