import { brandConfig } from "../config/brand.config";
import {
  buildLeadCustomFieldValues,
  buildLeadTags,
  formatLeadTitle,
} from "../lib/kommo/mapper";
import {
  getKommoRuntimeConfig,
  hasCompleteProductionKommoConfig,
  processLeadSubmissionToKommo,
} from "../lib/kommo/leads";
import { buildStructuredLeadNote } from "../lib/kommo/notes";
import type { LeadSubmissionPayload } from "../types/form";
import { loadLocalEnvFiles } from "./env-loader";

loadLocalEnvFiles();

function buildFictitiousHomologationPayload(): LeadSubmissionPayload {
  const nowIso = new Date().toISOString();
  const suffix = nowIso.replace(/[-:TZ.]/g, "").slice(0, 12);

  return {
    form: {
      fullName: "TESTE DE INTEGRAÇÃO — João Homologação",
      company: "TESTE DE INTEGRAÇÃO — Frota Exemplo Ltda",
      role: "Gestor de Operações (Teste)",
      whatsapp: "(11) 99999-0101",
      email: "teste.integracao@exemplo.invalid",
      segment: "Transporte e logística",
      segmentOther: "",
      howDidYouHear: "Google",
      howDidYouHearOther: "",
      services: [
        "Envelopamento total",
        "Adesivação de frota (padronização)",
      ],
      servicesOther: "",
      projectObjective: "Padronizar a identidade visual da frota",
      projectObjectiveOther: "",
      surfaceTypes: ["Utilitário / Van", "Carro"],
      surfaceTypesOther: "",
      quantity: "2 a 5",
      artworkStatus: "Tenho logo, mas preciso criar a arte",
      projectDescription:
        "[TESTE DE INTEGRAÇÃO] Registro fictício preparado para homologação do formulário Casa do Adesivo / Em Foco. Não entrar em contato.",
      importance: 4,
      hasBudgetDefined: "Tenho uma estimativa, mas não está aprovado",
      investmentRange: "R$ 5.000 a R$ 15.000",
      paymentMethod: "Boleto / faturado para empresa",
      decisionRole: "Eu decido junto com outra(s) pessoa(s)",
      otherApprovers: ["Diretoria / Gerência"],
      otherApproversOther: "",
      approverContact: "TESTE DE INTEGRAÇÃO — Diretoria (sem contato real)",
      formalHiringProcess: "Não, é direto",
      desiredDeadline: "Em até 30 dias",
      deadlineDate: "",
      deadlineReason: "Chegada de veículos novos",
      deadlineReasonOther: "",
      vehicleAvailability:
        "Preciso agendar com antecedência (veículo em operação)",
      contactAuthorization: true,
      websiteUrl: "",
    },
    tracking: {
      firstTouch: {
        params: {
          utm_source: "google",
          utm_medium: "cpc",
          utm_campaign: "TESTE_DE_INTEGRACAO_FROTA",
          utm_content: "TESTE_CRIATIVO_01",
          utm_term: "envelopamento_frota_teste",
          gclid: `TESTE_GCLID_${suffix}`,
        },
        landingPage: "https://casa-do-adesivo.vercel.app/",
        referrer: "https://www.google.com/",
        capturedAt: nowIso,
        channel: "Google Ads",
      },
      lastNonDirectTouch: {
        params: {
          utm_source: "google",
          utm_medium: "cpc",
          utm_campaign: "TESTE_DE_INTEGRACAO_FROTA",
          utm_content: "TESTE_CRIATIVO_01",
          utm_term: "envelopamento_frota_teste",
          gclid: `TESTE_GCLID_${suffix}`,
        },
        landingPage: "https://casa-do-adesivo.vercel.app/",
        referrer: "https://www.google.com/",
        capturedAt: nowIso,
        channel: "Google Ads",
      },
      currentTouch: {
        params: {
          utm_source: "google",
          utm_medium: "cpc",
          utm_campaign: "TESTE_DE_INTEGRACAO_FROTA",
          utm_content: "TESTE_CRIATIVO_01",
          utm_term: "envelopamento_frota_teste",
          gclid: `TESTE_GCLID_${suffix}`,
        },
        landingPage: "https://casa-do-adesivo.vercel.app/",
        referrer: "https://www.google.com/",
        capturedAt: nowIso,
        channel: "Google Ads",
      },
      conversionPage: "https://casa-do-adesivo.vercel.app/",
      conversionAt: nowIso,
      effectiveChannel: "Google Ads",
      effectiveParams: {
        utm_source: "google",
        utm_medium: "cpc",
        utm_campaign: "TESTE_DE_INTEGRACAO_FROTA",
        utm_content: "TESTE_CRIATIVO_01",
        utm_term: "envelopamento_frota_teste",
        gclid: `TESTE_GCLID_${suffix}`,
      },
      attributionWindowDays: 30,
    },
    meta: {
      submissionId: `sub_teste_integracao_${suffix}`,
      eventId: `evt_teste_integracao_${suffix}`,
      submittedAt: nowIso,
      authorizationAt: nowIso,
      authorizationTermVersion: brandConfig.authorizationTermVersion,
      formVersion: brandConfig.formVersion,
    },
  };
}

async function main() {
  const executeLive = process.argv.includes("--confirm-live-test");
  const cfg = getKommoRuntimeConfig();
  const prodStatus = hasCompleteProductionKommoConfig(cfg);
  const payload = buildFictitiousHomologationPayload();
  const { customFieldsValues, mappedCodes, origemEnumId } =
    buildLeadCustomFieldValues({
      payload,
      optionalSubmissionFieldId: cfg.optionalSubmissionFieldId,
    });

  console.log("=== TESTE DE HOMOLOGAÇÃO KOMMO (DADOS FICTÍCIOS) ===");
  console.log(`Modo: ${executeLive ? "EXECUÇÃO REAL AUTORIZADA" : "DRY-RUN (NENHUM DADO ENVIADO)"}`);
  console.log(`Funil destino: ${cfg.pipelineId ?? "(não definido)"}`);
  console.log(`Etapa destino: ${cfg.statusId ?? "(não definido)"}`);
  console.log(`Responsável: ${cfg.responsibleUserId ?? "(padrão do CRM)"}`);
  console.log(`Título do lead: ${formatLeadTitle(payload.form.fullName, payload.form.services)}`);
  console.log(`Tags: ${buildLeadTags(payload).map((t) => t.name).join(", ")}`);
  console.log(`Campo Origem (498284) enum_id: ${origemEnumId ?? "(não atribuído)"}`);
  console.log(`Campos de rastreamento mapeados (${mappedCodes.length}): ${mappedCodes.join(", ")}`);
  console.log("Payload custom_fields_values:", JSON.stringify(customFieldsValues));
  console.log("\n--- PRÉVIA DA NOTA ---");
  console.log(buildStructuredLeadNote(payload));

  if (!executeLive) {
    console.log(
      "\nNenhum lead foi criado (dry-run). Após confirmar que a etapa destino não dispara automações indesejadas, execute com --confirm-live-test.",
    );
    return;
  }

  if (!prodStatus.ready) {
    console.error(
      `Erro: configuração incompleta (${prodStatus.missing.join(", ")}).`,
    );
    process.exit(1);
  }

  const result = await processLeadSubmissionToKommo(payload, {
    runtimeConfig: { ...cfg, appEnv: "production" },
  });

  console.log("\n=== RESULTADO DA HOMOLOGAÇÃO REAL ===");
  console.log({
    mode: result.mode,
    recovered: result.recovered,
    contactReused: result.contactReused,
    noteCreated: result.noteCreated,
    trackingFieldsMapped: result.trackingFieldsMapped,
    leadCreated: result.leadId > 0,
  });
}

main().catch((err) => {
  console.error(
    "Erro no teste de homologação:",
    err instanceof Error ? err.message : err,
  );
  process.exit(1);
});
