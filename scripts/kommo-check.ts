import { createKommoClientFromEnv } from "../lib/kommo/client";
import {
  getKommoRuntimeConfig,
  hasCompleteProductionKommoConfig,
} from "../lib/kommo/leads";
import { loadLocalEnvFiles } from "./env-loader";

loadLocalEnvFiles();

async function main() {
  const cfg = getKommoRuntimeConfig();
  const prodStatus = hasCompleteProductionKommoConfig(cfg);

  console.log("=== CASA DO ADESIVO — KOMMO CHECK ===");
  console.log(`APP_ENV: ${cfg.appEnv}`);
  console.log(`KOMMO_SUBDOMAIN: ${cfg.subdomain || "(não definido)"}`);
  console.log(
    `KOMMO_ACCESS_TOKEN: ${cfg.accessToken ? "(configurado)" : "(não definido)"}`,
  );
  console.log(`KOMMO_PIPELINE_ID: ${cfg.pipelineId ?? "(não definido)"}`);
  console.log(`KOMMO_STATUS_ID: ${cfg.statusId ?? "(não definido)"}`);
  console.log(
    `KOMMO_RESPONSIBLE_USER_ID: ${cfg.responsibleUserId ?? "(não definido)"}`,
  );
  console.log(
    `KOMMO_SUBMISSION_FIELD_ID (opcional): ${cfg.optionalSubmissionFieldId ?? "(não definido — submission_id gravado na nota)"}`,
  );
  console.log(
    `Configuração mínima para produção: ${
      prodStatus.ready
        ? "Completa"
        : `Incompleta (faltando: ${prodStatus.missing.join(", ")})`
    }`,
  );

  const client = createKommoClientFromEnv();
  if (!client) {
    console.log(
      "\nSem credenciais Kommo configuradas. Configure .env.local para testar a conexão real.",
    );
    process.exit(0);
  }

  const account = await client.getAccount();
  console.log("\nConexão autenticada com sucesso:");
  console.log(
    `- Conta: ${account.name} (ID ${account.id}, subdomínio ${account.subdomain})`,
  );
}

main().catch((err) => {
  console.error(
    "Erro ao verificar Kommo:",
    err instanceof Error ? err.message : err,
  );
  process.exit(1);
});
