import { IMPORTANCE_SCALE } from "@/config/form.config";
import { resolveEffectiveAvailability } from "./mapper";
import type { LeadSubmissionPayload } from "@/types/form";

function withOtherDetail(primary: string, other?: string): string {
  if (!primary) return "";
  if ((primary === "Outro" || primary === "Outros") && other?.trim()) {
    return `${primary} (${other.trim()})`;
  }
  return primary;
}

function listWithOtherDetail(list: string[], other?: string): string {
  if (!list || list.length === 0) return "";
  return list
    .map((item) =>
      item === "Outro" && other?.trim() ? `Outro (${other.trim()})` : item,
    )
    .join(", ");
}

function formatDatePtBr(isoDate: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate.trim());
  if (!match) return isoDate;
  return `${match[3]}/${match[2]}/${match[1]}`;
}

export function formatSubmittedAtFortaleza(isoTimestamp: string): string {
  const date = new Date(isoTimestamp);
  if (!Number.isFinite(date.getTime())) {
    return isoTimestamp;
  }
  return new Intl.DateTimeFormat("pt-BR", {
    timeZone: "America/Fortaleza",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  }).format(date);
}

/**
 * Formats the simplified commercial qualification note for Kommo.
 * Excludes contact/company/tracking/submission IDs (stored in dedicated CRM entities/fields).
 * Omits empty optional fields and formats date/time in pt-BR (America/Fortaleza).
 */
export function buildStructuredLeadNote(
  payload: LeadSubmissionPayload,
  options: { hasCompanySegmentFieldInCrm?: boolean } = {},
): string {
  const { form, meta } = payload;
  const effectiveAvailability = resolveEffectiveAvailability(
    form.surfaceTypes,
    form.vehicleAvailability,
  );
  const importanceLabel = IMPORTANCE_SCALE.find(
    (item) => item.value === form.importance,
  )?.label;

  const lines: string[] = ["NOVA QUALIFICAÇÃO — CASA DO ADESIVO"];

  if (!options.hasCompanySegmentFieldInCrm && form.segment.trim()) {
    lines.push(
      "",
      "PERFIL DO CLIENTE",
      `Segmento da empresa: ${withOtherDetail(form.segment, form.segmentOther)}`,
    );
  }

  lines.push(
    "",
    "NECESSIDADE",
    `Serviço solicitado: ${listWithOtherDetail(form.services, form.servicesOther)}`,
    `Principal objetivo do projeto: ${withOtherDetail(form.projectObjective, form.projectObjectiveOther)}`,
    `Tipo de veículo / superfície: ${listWithOtherDetail(form.surfaceTypes, form.surfaceTypesOther)}`,
    `Quantidade de veículos ou peças: ${form.quantity}`,
    `Arte / identidade visual: ${form.artworkStatus}`,
  );

  if (form.projectDescription?.trim()) {
    lines.push(`Descrição do projeto: ${form.projectDescription.trim()}`);
  }

  if (form.importance) {
    lines.push(
      `Importância para o negócio: ${form.importance} / 5${
        importanceLabel ? ` (${importanceLabel})` : ""
      }`,
    );
  }

  lines.push(
    "",
    "INVESTIMENTO",
    `Orçamento definido: ${form.hasBudgetDefined}`,
    `Faixa de investimento prevista: ${form.investmentRange}`,
    `Forma de pagamento preferida: ${form.paymentMethod}`,
    "",
    "DECISÃO",
    `Papel na decisão de compra: ${form.decisionRole}`,
    `Quem mais precisa aprovar: ${listWithOtherDetail(form.otherApprovers, form.otherApproversOther)}`,
  );

  if (form.approverContact?.trim()) {
    lines.push(`Nome e contato do aprovador: ${form.approverContact.trim()}`);
  }

  lines.push(`Processo formal de contratação: ${form.formalHiringProcess}`);

  lines.push(
    "",
    "PRAZO",
    `Prazo desejado: ${form.desiredDeadline}`,
  );

  if (form.deadlineDate?.trim()) {
    lines.push(`Data limite: ${formatDatePtBr(form.deadlineDate)}`);
  }

  if (form.deadlineReason?.trim()) {
    lines.push(
      `Motivação do prazo: ${withOtherDetail(form.deadlineReason, form.deadlineReasonOther)}`,
    );
  }

  lines.push(`Disponibilidade: ${effectiveAvailability}`);

  lines.push(
    "",
    "RODAPÉ",
    `Autorização de contato: ${form.contactAuthorization ? "Confirmada" : "Não confirmada"}`,
    `Versão do termo de autorização: ${meta.authorizationTermVersion}`,
    `Data e horário do envio: ${formatSubmittedAtFortaleza(meta.submittedAt)} (America/Fortaleza)`,
  );

  return lines.join("\n");
}
