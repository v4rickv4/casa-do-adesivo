import { createKommoClientFromEnv } from "../lib/kommo/client";
import { extractTrackingFieldsFromDefinitions } from "../lib/kommo/fields";
import type { KommoCustomFieldDefinition } from "../types/kommo";
import { loadLocalEnvFiles } from "./env-loader";

loadLocalEnvFiles();

function printRequiredFields(
  entityLabel: string,
  fields: KommoCustomFieldDefinition[],
) {
  const required = fields.filter(
    (f) => f.is_required || (f.required_statuses && f.required_statuses.length > 0),
  );
  if (required.length === 0) {
    console.log(`- ${entityLabel}: nenhum campo obrigatório encontrado.`);
    return;
  }
  console.log(`- ${entityLabel}:`);
  for (const field of required) {
    const statuses = (field.required_statuses ?? [])
      .map((rs) => `funil ${rs.pipeline_id} / etapa ${rs.status_id}`)
      .join(", ");
    console.log(
      `  * [${field.id}] ${field.name} (type=${field.type}${field.code ? `, code=${field.code}` : ""}) | is_required=${Boolean(field.is_required)}${statuses ? ` | etapas=[${statuses}]` : ""}`,
    );
  }
}

async function main() {
  const client = createKommoClientFromEnv();
  if (!client) {
    console.error(
      "Erro: defina KOMMO_SUBDOMAIN e KOMMO_ACCESS_TOKEN antes de executar a descoberta.",
    );
    process.exit(1);
  }

  const [account, pipelines, users, leadFields, contactFields, companyFields] =
    await Promise.all([
      client.getAccount(),
      client.getPipelines(),
      client.getUsers(),
      client.getCustomFields("leads"),
      client.getCustomFields("contacts"),
      client.getCustomFields("companies"),
    ]);

  console.log("=== CONTA KOMMO ===");
  console.log(`- ID: ${account.id}`);
  console.log(`- Nome: ${account.name}`);
  console.log(`- Subdomínio: ${account.subdomain}`);

  console.log("\n=== FUNIS E ETAPAS ===");
  for (const pipeline of pipelines) {
    console.log(
      `Funil [${pipeline.id}] ${pipeline.name} (principal: ${pipeline.is_main}, arquivo: ${pipeline.is_archive})`,
    );
    for (const status of pipeline._embedded?.statuses ?? []) {
      console.log(`  - Etapa [${status.id}] ${status.name}`);
    }
  }

  console.log("\n=== USUÁRIOS ===");
  for (const user of users) {
    console.log(`- [${user.id}] ${user.name} <${user.email}>`);
  }

  const trackingFields = extractTrackingFieldsFromDefinitions(leadFields);
  console.log("\n=== CAMPOS NATIVOS DE RASTREAMENTO (tracking_data) ===");
  if (trackingFields.length === 0) {
    console.log("Nenhum campo tracking_data encontrado em /api/v4/leads/custom_fields.");
  } else {
    for (const field of trackingFields) {
      console.log(`- [${field.id}] ${field.name} | code=${field.code} | type=${field.type}`);
    }
  }

  console.log("\n=== CAMPOS OBRIGATÓRIOS EXISTENTES ===");
  printRequiredFields("Leads", leadFields);
  printRequiredFields("Contatos", contactFields);
  printRequiredFields("Empresas", companyFields);
}

main().catch((err) => {
  console.error(
    "Erro na descoberta Kommo:",
    err instanceof Error ? err.message : err,
  );
  process.exit(1);
});
