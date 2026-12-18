import { createKommoClientFromEnv } from "../lib/kommo/client";
import { getKommoRuntimeConfig } from "../lib/kommo/leads";
import { loadLocalEnvFiles } from "./env-loader";

loadLocalEnvFiles();

async function main() {
  const client = createKommoClientFromEnv();
  if (!client) {
    console.error("Credenciais do Kommo não configuradas.");
    process.exit(1);
  }

  const cfg = getKommoRuntimeConfig();
  const queryArg = process.argv[2]?.trim();

  const leads = await client.getLeads({
    ...(queryArg ? { query: queryArg } : {}),
    limit: 20,
    with: "contacts,companies",
  });

  const matching = leads
    .filter((l) => !cfg.pipelineId || l.pipeline_id === cfg.pipelineId)
    .sort((a, b) => (b.created_at ?? 0) - (a.created_at ?? 0));

  const target = matching[0];
  if (!target) {
    console.log("Nenhum lead encontrado para o filtro informado.");
    return;
  }

  const [fullLead, notes] = await Promise.all([
    client.getLeadById(target.id, "contacts,companies"),
    client.getLeadNotes(target.id),
  ]);

  const contactId = fullLead._embedded?.contacts?.[0]?.id;
  const companyId = fullLead._embedded?.companies?.[0]?.id;

  const [contact, company] = await Promise.all([
    contactId ? client.getContactById(contactId) : Promise.resolve(null),
    companyId ? client.getCompanyById(companyId) : Promise.resolve(null),
  ]);

  console.log("=== VERIFICAÇÃO REAL DO LEAD NO KOMMO ===");
  console.log({
    leadId: fullLead.id,
    name: fullLead.name,
    pipeline_id: fullLead.pipeline_id,
    status_id: fullLead.status_id,
    responsible_user_id: fullLead.responsible_user_id,
    tags: (fullLead._embedded?.tags ?? []).map((t) => t.name),
    tracking_and_custom_fields: (fullLead.custom_fields_values ?? []).map((cf) => ({
      field_id: cf.field_id,
      field_code: cf.field_code,
      values: cf.values,
    })),
  });

  if (contact) {
    console.log("\n=== CONTATO VINCULADO ===");
    console.log({
      contactId: contact.id,
      name: contact.name,
      custom_fields_values: contact.custom_fields_values,
    });
  }

  if (company) {
    console.log("\n=== EMPRESA VINCULADA ===");
    console.log({
      companyId: company.id,
      name: company.name,
    });
  } else {
    console.log("\n=== EMPRESA VINCULADA ===");
    console.log("Nenhuma empresa vinculada (não informada ou PF).");
  }

  console.log("\n=== NOTAS NO HISTÓRICO DO LEAD ===");
  for (const note of notes) {
    console.log(`--- Nota [${note.id}] (${note.note_type}) ---`);
    console.log(note.params?.text ?? "(sem texto)");
  }
}

main().catch((err) => {
  console.error(
    "Erro ao verificar lead no Kommo:",
    err instanceof Error ? err.message : err,
  );
  process.exit(1);
});
