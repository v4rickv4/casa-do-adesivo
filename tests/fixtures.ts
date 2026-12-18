import type { LeadSubmissionPayload } from "@/types/form";
import type {
  KommoCustomFieldDefinition,
  KommoTrackingFieldDescriptor,
} from "@/types/kommo";

export function createSampleSubmissionPayload(
  overrides: Partial<LeadSubmissionPayload["form"]> = {},
): LeadSubmissionPayload {
  return {
    form: {
      fullName: "João Silva",
      company: "Logística Rápida Ltda",
      role: "Gerente de Frota",
      whatsapp: "(11) 99988-7766",
      email: "joao@logisticarapida.com.br",
      segment: "Transporte e logística",
      segmentOther: "",
      howDidYouHear: "Google",
      howDidYouHearOther: "",
      services: [
        "Adesivação de frota (padronização)",
        "Envelopamento parcial / adesivação",
      ],
      servicesOther: "",
      projectObjective: "Padronizar a identidade visual da frota",
      projectObjectiveOther: "",
      surfaceTypes: ["Utilitário / Van", "Caminhão / Baú"],
      surfaceTypesOther: "",
      quantity: "6 a 20",
      artworkStatus: "Tenho logo, mas preciso criar a arte",
      projectDescription: "Queremos padronizar 8 veículos da frota regional.",
      importance: 5,
      hasBudgetDefined: "Sim, valor definido e aprovado",
      investmentRange: "R$ 15.000 a R$ 50.000",
      paymentMethod: "Boleto / faturado para empresa",
      decisionRole: "Eu decido junto com outra(s) pessoa(s)",
      otherApprovers: ["Diretoria / Gerência", "Financeiro"],
      otherApproversOther: "",
      approverContact: "Carlos — (11) 98888-1111",
      formalHiringProcess: "Sim, precisa de cadastro de fornecedor / contrato",
      desiredDeadline: "Urgente — até 7 dias",
      deadlineDate: "2026-12-28",
      deadlineReason: "Início de contrato com cliente",
      deadlineReasonOther: "",
      vehicleAvailability:
        "Preciso agendar com antecedência (veículo em operação)",
      contactAuthorization: true,
      websiteUrl: "",
      ...overrides,
    },
    tracking: {
      firstTouch: {
        params: {
          utm_source: "google",
          utm_medium: "cpc",
          utm_campaign: "frota_2026",
          gclid: "gclid_abc_123",
        },
        landingPage: "https://casadoadesivo.com.br/",
        referrer: "https://www.google.com/",
        capturedAt: "2026-12-17T18:00:00.000Z",
        channel: "Google Ads",
      },
      lastNonDirectTouch: {
        params: {
          utm_source: "google",
          utm_medium: "cpc",
          utm_campaign: "frota_2026",
          gclid: "gclid_abc_123",
        },
        landingPage: "https://casadoadesivo.com.br/",
        referrer: "https://www.google.com/",
        capturedAt: "2026-12-17T18:00:00.000Z",
        channel: "Google Ads",
      },
      currentTouch: {
        params: {
          utm_source: "google",
          utm_medium: "cpc",
          utm_campaign: "frota_2026",
          gclid: "gclid_abc_123",
        },
        landingPage: "https://casadoadesivo.com.br/",
        referrer: "https://www.google.com/",
        capturedAt: "2026-12-17T18:00:00.000Z",
        channel: "Google Ads",
      },
      conversionPage: "https://casadoadesivo.com.br/",
      conversionAt: "2026-12-17T18:05:00.000Z",
      effectiveChannel: "Google Ads",
      effectiveParams: {
        utm_source: "google",
        utm_medium: "cpc",
        utm_campaign: "frota_2026",
        gclid: "gclid_abc_123",
      },
      attributionWindowDays: 30,
    },
    meta: {
      submissionId: "sub_test_12345678",
      eventId: "evt_test_12345678",
      submittedAt: "2026-12-17T18:05:00.000Z",
      authorizationAt: "2026-12-17T18:05:00.000Z",
      authorizationTermVersion: "2026-12-v1",
      formVersion: "1.0.0",
    },
  };
}

export const SAMPLE_LEAD_CUSTOM_FIELDS_RESPONSE: KommoCustomFieldDefinition[] = [
  {
    id: 9001,
    name: "utm_source",
    type: "tracking_data",
    code: "UTM_SOURCE",
  },
  {
    id: 9002,
    name: "utm_medium",
    type: "tracking_data",
    code: "UTM_MEDIUM",
  },
  {
    id: 9003,
    name: "utm_campaign",
    type: "tracking_data",
    code: "UTM_CAMPAIGN",
  },
  {
    id: 9004,
    name: "utm_content",
    type: "tracking_data",
    code: "UTM_CONTENT",
  },
  {
    id: 9005,
    name: "utm_term",
    type: "tracking_data",
    code: "UTM_TERM",
  },
  {
    id: 9006,
    name: "gclid",
    type: "tracking_data",
    code: "GCLID",
  },
  {
    id: 9007,
    name: "fbclid",
    type: "tracking_data",
    code: "FBCLID",
  },
];

export const SAMPLE_DISCOVERED_TRACKING_FIELDS: KommoTrackingFieldDescriptor[] =
  SAMPLE_LEAD_CUSTOM_FIELDS_RESPONSE.map((f) => ({
    id: f.id,
    name: f.name,
    code: f.code!,
    type: f.type,
  }));
