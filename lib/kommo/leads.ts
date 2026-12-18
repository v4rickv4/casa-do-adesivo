import crypto from "node:crypto";
import { getOptionalSubmissionFieldId } from "@/config/kommo-fields.config";
import { normalizeBrazilianPhoneToE164 } from "@/lib/utils/phone";
import { logSafe } from "@/lib/security/logger";
import type { LeadSubmissionPayload } from "@/types/form";
import type { KommoLead, KommoLeadSyncResult } from "@/types/kommo";
import { KommoApiError, KommoClient } from "./client";
import { findOrCreateCompany } from "./companies";
import { findOrCreateContact } from "./contacts";
import { discoverLeadTrackingFields } from "./fields";
import {
  buildLeadCustomFieldValues,
  buildLeadTags,
  formatLeadTitle,
} from "./mapper";
import { buildStructuredLeadNote } from "./notes";

export interface KommoRuntimeConfig {
  appEnv: string;
  subdomain: string;
  accessToken: string;
  recoverySecret?: string;
  pipelineId?: number;
  statusId?: number;
  responsibleUserId?: number;
  optionalSubmissionFieldId?: number;
}

interface SubmissionMemoryEntry {
  leadId: number;
  contactId: number;
  companyId?: number;
  noteCreated: boolean;
  trackingFieldsMapped: string[];
  createdAt: number;
}

const MEMORY_TTL_MS = 60 * 60 * 1000;
const submissionMemory = new Map<string, SubmissionMemoryEntry>();

export function clearSubmissionMemoryCache(): void {
  submissionMemory.clear();
}

function saveMemoryEntry(
  submissionId: string,
  entry: SubmissionMemoryEntry,
): void {
  if (submissionMemory.size > 500) {
    const now = Date.now();
    for (const [k, v] of submissionMemory.entries()) {
      if (now - v.createdAt > MEMORY_TTL_MS) {
        submissionMemory.delete(k);
      }
    }
  }
  submissionMemory.set(submissionId, entry);
}

function deriveEncryptionKey(secret: string): Buffer {
  return crypto
    .createHash("sha256")
    .update(`casa-do-adesivo-recovery:${secret}`)
    .digest();
}

export function createRecoveryToken(
  data: {
    submissionId: string;
    leadId: number;
    contactId: number;
    companyId?: number;
  },
  secret: string,
): string {
  const key = deriveEncryptionKey(secret);
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
  const payload = JSON.stringify({
    ...data,
    exp: Date.now() + MEMORY_TTL_MS,
  });
  const encrypted = Buffer.concat([
    cipher.update(payload, "utf8"),
    cipher.final(),
  ]);
  const tag = cipher.getAuthTag();
  return Buffer.concat([iv, tag, encrypted]).toString("base64url");
}

export function verifyRecoveryToken(
  token: string | undefined,
  expectedSubmissionId: string,
  secret: string,
): { leadId: number; contactId: number; companyId?: number } | null {
  if (!token || !secret) return null;
  try {
    const raw = Buffer.from(token, "base64url");
    if (raw.length < 29) return null;
    const iv = raw.subarray(0, 12);
    const tag = raw.subarray(12, 28);
    const ciphertext = raw.subarray(28);
    const key = deriveEncryptionKey(secret);
    const decipher = crypto.createDecipheriv("aes-256-gcm", key, iv);
    decipher.setAuthTag(tag);
    const decoded = Buffer.concat([
      decipher.update(ciphertext),
      decipher.final(),
    ]).toString("utf8");
    const parsed = JSON.parse(decoded) as {
      submissionId?: string;
      leadId?: number;
      contactId?: number;
      companyId?: number;
      exp?: number;
    };
    if (
      parsed.submissionId !== expectedSubmissionId ||
      typeof parsed.leadId !== "number" ||
      typeof parsed.exp !== "number" ||
      parsed.exp < Date.now()
    ) {
      return null;
    }
    return {
      leadId: parsed.leadId,
      contactId: typeof parsed.contactId === "number" ? parsed.contactId : 0,
      companyId: parsed.companyId,
    };
  } catch {
    return null;
  }
}

export function getKommoRuntimeConfig(): KommoRuntimeConfig {
  const appEnv =
    process.env.APP_ENV?.trim() || process.env.NODE_ENV || "development";
  const subdomain = process.env.KOMMO_SUBDOMAIN?.trim() || "";
  const accessToken = process.env.KOMMO_ACCESS_TOKEN?.trim() || "";
  const recoverySecret = process.env.RECOVERY_TOKEN_SECRET?.trim() || "";
  const pipelineRaw = Number(process.env.KOMMO_PIPELINE_ID || "");
  const statusRaw = Number(process.env.KOMMO_STATUS_ID || "");
  const respRaw = Number(process.env.KOMMO_RESPONSIBLE_USER_ID || "");

  return {
    appEnv,
    subdomain,
    accessToken,
    ...(recoverySecret ? { recoverySecret } : {}),
    pipelineId:
      Number.isFinite(pipelineRaw) && pipelineRaw > 0 ? pipelineRaw : undefined,
    statusId:
      Number.isFinite(statusRaw) && statusRaw > 0 ? statusRaw : undefined,
    responsibleUserId:
      Number.isFinite(respRaw) && respRaw > 0 ? respRaw : undefined,
    optionalSubmissionFieldId: getOptionalSubmissionFieldId(),
  };
}

export function hasCompleteProductionKommoConfig(cfg: KommoRuntimeConfig): {
  ready: boolean;
  missing: string[];
} {
  const missing: string[] = [];
  if (!cfg.subdomain) missing.push("KOMMO_SUBDOMAIN");
  if (!cfg.accessToken) missing.push("KOMMO_ACCESS_TOKEN");
  if (!cfg.pipelineId) missing.push("KOMMO_PIPELINE_ID");
  if (!cfg.statusId) missing.push("KOMMO_STATUS_ID");
  return { ready: missing.length === 0, missing };
}

function extractSubmissionIdFromLead(
  lead: KommoLead,
  submissionFieldId: number,
): string | null {
  for (const field of lead.custom_fields_values ?? []) {
    if (field.field_id === submissionFieldId) {
      const value = field.values?.[0]?.value;
      if (typeof value === "string" && value.trim()) {
        return value.trim();
      }
    }
  }
  return null;
}

export async function findLeadBySubmissionId(
  client: KommoClient,
  submissionId: string,
  submissionFieldId?: number,
): Promise<KommoLead | null> {
  if (!submissionFieldId) return null;

  const candidates = await client.getLeads({
    query: submissionId,
    limit: 25,
    with: "contacts",
  });

  for (const lead of candidates) {
    const val = extractSubmissionIdFromLead(lead, submissionFieldId);
    if (val === submissionId) {
      return lead;
    }
  }
  return null;
}

export async function processLeadSubmissionToKommo(
  payload: LeadSubmissionPayload,
  options: {
    client?: KommoClient;
    runtimeConfig?: KommoRuntimeConfig;
    skipTrackingCache?: boolean;
  } = {},
): Promise<KommoLeadSyncResult> {
  const cfg = options.runtimeConfig ?? getKommoRuntimeConfig();
  const normalizedPhone = normalizeBrazilianPhoneToE164(payload.form.whatsapp);
  if (!normalizedPhone) {
    throw new KommoApiError(
      "Número de WhatsApp inválido para normalização E.164.",
      {
        status: 400,
        code: "INVALID_PHONE",
      },
    );
  }

  const prodStatus = hasCompleteProductionKommoConfig(cfg);
  const isProd = cfg.appEnv === "production";

  if (!cfg.subdomain || !cfg.accessToken) {
    if (isProd) {
      throw new KommoApiError(
        `Configuração do Kommo incompleta em produção: ${prodStatus.missing.join(", ")}.`,
        {
          status: 503,
          code: "KOMMO_NOT_CONFIGURED",
        },
      );
    }

    logSafe("info", "kommo_development_mock_submission", {
      submissionId: payload.meta.submissionId,
      channel: payload.tracking.effectiveChannel,
      servicesCount: payload.form.services.length,
    });

    return {
      leadId: 0,
      contactId: 0,
      recovered: false,
      contactReused: false,
      noteCreated: true,
      trackingFieldsMapped: [],
      mode: "development_mock",
    };
  }

  if (isProd && !prodStatus.ready) {
    throw new KommoApiError(
      `Configuração do Kommo incompleta em produção: ${prodStatus.missing.join(", ")}.`,
      {
        status: 503,
        code: "KOMMO_CONFIG_INCOMPLETE",
      },
    );
  }

  const client =
    options.client ??
    new KommoClient({
      subdomain: cfg.subdomain,
      accessToken: cfg.accessToken,
    });

  const submissionId = payload.meta.submissionId;

  // 1. Check in-memory state or signed recoveryToken from a previous partial failure
  const memEntry = submissionMemory.get(submissionId);
  if (memEntry && memEntry.noteCreated) {
    logSafe("info", "kommo_submission_recovered_memory", {
      submissionId,
      leadId: memEntry.leadId,
    });
    return {
      leadId: memEntry.leadId,
      contactId: memEntry.contactId,
      companyId: memEntry.companyId,
      recovered: true,
      contactReused: true,
      noteCreated: true,
      trackingFieldsMapped: memEntry.trackingFieldsMapped,
      mode: "production",
    };
  }

  const tokenEncryptionSecret = cfg.recoverySecret || cfg.accessToken;

  const tokenRecovery = verifyRecoveryToken(
    payload.meta.recoveryToken,
    submissionId,
    tokenEncryptionSecret,
  );

  let leadId: number | undefined = memEntry?.leadId ?? tokenRecovery?.leadId;
  let contactId: number = memEntry?.contactId ?? tokenRecovery?.contactId ?? 0;
  let companyId: number | undefined =
    memEntry?.companyId ?? tokenRecovery?.companyId;
  let contactReused = Boolean(leadId);
  let recovered = Boolean(leadId);
  let trackingFieldsMapped: string[] = memEntry?.trackingFieldsMapped ?? [];

  // 2. If optional technical field is configured, check CRM for an existing lead with this submissionId
  if (!leadId && cfg.optionalSubmissionFieldId) {
    const existingLead = await findLeadBySubmissionId(
      client,
      submissionId,
      cfg.optionalSubmissionFieldId,
    );
    if (existingLead) {
      leadId = existingLead.id;
      contactId = existingLead._embedded?.contacts?.[0]?.id ?? 0;
      recovered = true;
      contactReused = true;
      logSafe("info", "kommo_submission_recovered_crm", {
        submissionId,
        leadId,
      });
    }
  }

  // 3. Create Contact, Company (optional), and Lead ONLY if leadId was not already recovered
  if (!leadId) {
    // Auto-discover tracking_data fields via GET /api/v4/leads/custom_fields (never alters CRM schema)
    let discoveredTrackingFields: Awaited<
      ReturnType<typeof discoverLeadTrackingFields>
    > = [];
    try {
      discoveredTrackingFields = await discoverLeadTrackingFields(client, {
        cacheKey: options.skipTrackingCache ? undefined : cfg.subdomain,
        skipCache: options.skipTrackingCache,
      });
    } catch (err) {
      // Non-fatal: UTMs will still be recorded in the structured note even if discovery fails transiently
      logSafe("warn", "kommo_tracking_discovery_failed", {
        submissionId,
        reason: err instanceof Error ? err.message : "unknown",
      });
    }

    const contactResult = await findOrCreateContact(client, {
      name: payload.form.fullName,
      phoneE164: normalizedPhone,
      email: payload.form.email || undefined,
      role: payload.form.role || undefined,
      responsibleUserId: cfg.responsibleUserId,
    });
    contactId = contactResult.contact.id;
    contactReused = contactResult.reused;

    if (payload.form.company.trim()) {
      const companyResult = await findOrCreateCompany(client, {
        name: payload.form.company.trim(),
        responsibleUserId: cfg.responsibleUserId,
      });
      companyId = companyResult?.company.id;
    }

    const { customFieldsValues, mappedCodes } = buildLeadCustomFieldValues({
      payload,
      discoveredTrackingFields,
      optionalSubmissionFieldId: cfg.optionalSubmissionFieldId,
    });
    trackingFieldsMapped = mappedCodes;

    const leadBody: Record<string, unknown> = {
      name: formatLeadTitle(payload.form.fullName, payload.form.services),
      ...(cfg.pipelineId ? { pipeline_id: cfg.pipelineId } : {}),
      ...(cfg.statusId ? { status_id: cfg.statusId } : {}),
      ...(cfg.responsibleUserId
        ? { responsible_user_id: cfg.responsibleUserId }
        : {}),
      ...(customFieldsValues.length > 0
        ? { custom_fields_values: customFieldsValues }
        : {}),
      _embedded: {
        tags: buildLeadTags(payload),
        contacts: [{ id: contactId }],
        ...(companyId ? { companies: [{ id: companyId }] } : {}),
      },
    };

    try {
      const createdLeads = await client.createLeads([leadBody]);
      const created = createdLeads[0];
      if (!created) {
        throw new KommoApiError("Kommo não confirmou a criação do lead.", {
          status: 502,
          code: "KOMMO_EMPTY_LEAD_RESPONSE",
        });
      }
      leadId = created.id;
    } catch (err) {
      if (
        err instanceof KommoApiError &&
        (err.isTimeout || err.status >= 500) &&
        cfg.optionalSubmissionFieldId
      ) {
        const reconciled = await findLeadBySubmissionId(
          client,
          submissionId,
          cfg.optionalSubmissionFieldId,
        );
        if (reconciled) {
          leadId = reconciled.id;
          recovered = true;
        } else {
          throw err;
        }
      } else {
        throw err;
      }
    }
  }

  // 4. Add the structured qualification note via POST /api/v4/leads/notes
  // If this fails, do NOT recreate the lead on retry; return recoveryToken & cache entry.
  let noteCreated = false;
  let noteError: string | undefined;
  let recoveryToken: string | undefined;

  try {
    const noteText = buildStructuredLeadNote(payload);
    const notes = await client.createLeadNotes([
      {
        entity_id: leadId,
        note_type: "common",
        params: { text: noteText },
      },
    ]);
    noteCreated = notes.length > 0;
  } catch (err) {
    noteCreated = false;
    noteError =
      err instanceof Error
        ? err.message
        : "Falha ao gravar nota de qualificação no Kommo.";
    recoveryToken = createRecoveryToken(
      { submissionId, leadId, contactId, companyId },
      tokenEncryptionSecret,
    );
    logSafe("warn", "kommo_note_creation_failed_partial", {
      submissionId,
      leadId,
      reason: noteError,
    });
  }

  saveMemoryEntry(submissionId, {
    leadId,
    contactId,
    companyId,
    noteCreated,
    trackingFieldsMapped,
    createdAt: Date.now(),
  });

  return {
    leadId,
    contactId,
    companyId,
    recovered,
    contactReused,
    noteCreated,
    noteError,
    ...(recoveryToken ? { recoveryToken } : {}),
    trackingFieldsMapped,
    mode: "production",
  };
}
