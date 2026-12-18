import {
  KOMMO_ORIGEM_FIELD,
  KOMMO_REAL_TRACKING_FIELDS,
} from "../config/kommo-fields.config";
import { createKommoClientFromEnv } from "../lib/kommo/client";
import {
  extractTrackingFieldsFromDefinitions,
  findBlockingRequiredLeadFields,
} from "../lib/kommo/fields";
import {
  getKommoRuntimeConfig,
  hasCompleteProductionKommoConfig,
} from "../lib/kommo/leads";
import { loadLocalEnvFiles } from "./env-loader";

loadLocalEnvFiles();

async function main() {
  const cfg = getKommoRuntimeConfig();
  const prodStatus = hasCompleteProductionKommoConfig(cfg);

  console.log("=== CASA DO ADESIVO — KOMMO VALIDATE ===");
  if (!prodStatus.ready) {
    console.log(
      `AVISO: Variáveis pendentes para produção: ${prodStatus.missing.join(", ")}`,
    );
  }

  const client = createKommoClientFromEnv();
  if (!client) {
    console.error(
      "Erro: defina KOMMO_SUBDOMAIN e KOMMO_ACCESS_TOKEN para validar contra a conta real.",
    );
    process.exit(1);
  }

  const [pipelines, users, leadFields, webhooks] = await Promise.all([
    client.getPipelines(),
    client.getUsers(),
    client.getCustomFields("leads"),
    client.getWebhooks().catch(() => []),
  ]);

  let hasErrors = false;

  if (cfg.pipelineId) {
    const pipeline = pipelines.find((p) => p.id === cfg.pipelineId);
    if (!pipeline) {
      console.error(`ERRO: Funil KOMMO_PIPELINE_ID=${cfg.pipelineId} não encontrado.`);
      hasErrors = true;
    } else {
      console.log(`OK: Funil [${pipeline.id}] ${pipeline.name}`);
      if (cfg.statusId) {
        const status = pipeline._embedded?.statuses?.find(
          (s) => s.id === cfg.statusId,
        );
        if (!status) {
          console.error(
            `ERRO: Etapa KOMMO_STATUS_ID=${cfg.statusId} não pertence ao funil ${pipeline.name}.`,
          );
          hasErrors = true;
        } else {
          console.log(`OK: Etapa [${status.id}] ${status.name}`);
        }
      }
    }
  } else {
    console.warn("AVISO: KOMMO_PIPELINE_ID não definido.");
    hasErrors = true;
  }

  if (cfg.responsibleUserId) {
    const user = users.find((u) => u.id === cfg.responsibleUserId);
    if (!user) {
      console.error(
        `ERRO: Usuário KOMMO_RESPONSIBLE_USER_ID=${cfg.responsibleUserId} não encontrado.`,
      );
      hasErrors = true;
    } else {
      console.log(`OK: Responsável [${user.id}] ${user.name}`);
    }
  } else {
    console.log("INFO: KOMMO_RESPONSIBLE_USER_ID não definido (usará padrão do CRM).");
  }

  if (cfg.optionalSubmissionFieldId) {
    const subField = leadFields.find((f) => f.id === cfg.optionalSubmissionFieldId);
    if (!subField) {
      console.error(
        `ERRO: Campo técnico KOMMO_SUBMISSION_FIELD_ID=${cfg.optionalSubmissionFieldId} não encontrado em leads.`,
      );
      hasErrors = true;
    } else {
      console.log(
        `OK: Campo técnico de controle [${subField.id}] ${subField.name} (type=${subField.type})`,
      );
    }
  }

  // Verify all 16 real tracking IDs and Origem field (498284) exist in the account
  const discoveredTracking = extractTrackingFieldsFromDefinitions(leadFields);
  const byId = new Map(discoveredTracking.map((f) => [f.id, f]));
  console.log("\n=== VALIDAÇÃO DOS 16 CAMPOS DE RASTREAMENTO ===");
  for (const expected of KOMMO_REAL_TRACKING_FIELDS) {
    const found = byId.get(expected.id);
    if (!found) {
      console.error(
        `ERRO: Campo de rastreamento ${expected.code} (ID ${expected.id}) não encontrado.`,
      );
      hasErrors = true;
    } else {
      console.log(`OK: [${found.id}] ${found.code} (${found.name})`);
    }
  }

  console.log("\n=== VALIDAÇÃO DO CAMPO ORIGEM (498284) ===");
  const origemField = leadFields.find((f) => f.id === KOMMO_ORIGEM_FIELD.fieldId);
  if (!origemField) {
    console.error(`ERRO: Campo Origem (${KOMMO_ORIGEM_FIELD.fieldId}) não encontrado.`);
    hasErrors = true;
  } else {
    const enumIds = new Set((origemField.enums ?? []).map((e) => e.id));
    for (const [key, enumId] of Object.entries(KOMMO_ORIGEM_FIELD.enums)) {
      if (!enumIds.has(enumId)) {
        console.error(`ERRO: enum_id ${enumId} (${key}) ausente em Origem.`);
        hasErrors = true;
      } else {
        console.log(`OK: Origem.${key} -> enum_id ${enumId}`);
      }
    }
  }

  // Check account-wide webhooks (read-only)
  console.log("\n=== WEBHOOKS DE CONTA DETECTADOS (LEITURA) ===");
  if (webhooks.length === 0) {
    console.log("Nenhum webhook global ativo retornado por GET /api/v4/webhooks.");
  } else {
    for (const wh of webhooks) {
      console.log(
        `- Webhook [${wh.id}] disabled=${Boolean(wh.disabled)} | eventos=[${(wh.settings ?? []).join(", ")}]`,
      );
    }
  }
  console.log(
    "OBS: Automações visuais do Digital Pipeline (Salesbots, mensagens WhatsApp, tarefas na etapa) ficam na aba 'Automatizar' do funil no Kommo e devem ser conferidas no painel antes do teste real.",
  );

  // Identify required CRM fields that could block lead creation
  const blockers = findBlockingRequiredLeadFields(
    leadFields,
    cfg.pipelineId,
    cfg.statusId,
  );
  console.log("\n=== CAMPOS OBRIGATÓRIOS DETECTADOS NO CRM ===");
  if (blockers.length === 0) {
    console.log(
      "Nenhum campo personalizado obrigatório impeditivo encontrado para o funil/etapa configurados.",
    );
  } else {
    hasErrors = true;
    console.error(
      "ATENÇÃO: Os seguintes campos obrigatórios no Kommo podem impedir a criação de leads:",
    );
    for (const b of blockers) {
      console.error(`  - [${b.id}] ${b.name} (${b.type}) — ${b.reason}`);
    }
  }

  if (hasErrors) {
    process.exit(1);
  }
  console.log("\nValidação concluída com sucesso.");
}

main().catch((err) => {
  console.error(
    "Erro na validação Kommo:",
    err instanceof Error ? err.message : err,
  );
  process.exit(1);
});
