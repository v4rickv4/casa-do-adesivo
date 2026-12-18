import type {
  KommoCustomFieldDefinition,
  KommoTrackingFieldDescriptor,
} from "@/types/kommo";
import type { KommoClient } from "./client";

const TRACKING_CACHE_TTL_MS = 5 * 60 * 1000;
const trackingCache = new Map<
  string,
  { expiresAt: number; fields: KommoTrackingFieldDescriptor[] }
>();

export function extractTrackingFieldsFromDefinitions(
  fields: KommoCustomFieldDefinition[],
): KommoTrackingFieldDescriptor[] {
  const discovered: KommoTrackingFieldDescriptor[] = [];

  for (const field of fields) {
    if (field.type === "tracking_data" && field.code) {
      discovered.push({
        id: field.id,
        name: field.name,
        code: field.code,
        type: field.type,
      });
    }
  }

  return discovered;
}

/**
 * Automatically discovers native tracking_data fields via GET /api/v4/leads/custom_fields.
 * Caches briefly per subdomain when cacheKey is supplied.
 */
export async function discoverLeadTrackingFields(
  client: KommoClient,
  options: { cacheKey?: string; skipCache?: boolean } = {},
): Promise<KommoTrackingFieldDescriptor[]> {
  const cacheKey = options.cacheKey;
  if (cacheKey && !options.skipCache) {
    const cached = trackingCache.get(cacheKey);
    if (cached && cached.expiresAt > Date.now()) {
      return cached.fields;
    }
  }

  const allLeadFields = await client.getCustomFields("leads");
  const trackingFields = extractTrackingFieldsFromDefinitions(allLeadFields);

  if (cacheKey) {
    trackingCache.set(cacheKey, {
      expiresAt: Date.now() + TRACKING_CACHE_TTL_MS,
      fields: trackingFields,
    });
  }

  return trackingFields;
}

export function clearTrackingFieldsCache(): void {
  trackingCache.clear();
}

export interface BlockingRequiredFieldReport {
  id: number;
  name: string;
  type: string;
  code?: string | null;
  reason: string;
}

/**
 * Inspects lead custom fields to identify any required CRM fields
 * that could block lead creation for the configured pipeline/status.
 */
export function findBlockingRequiredLeadFields(
  fields: KommoCustomFieldDefinition[],
  pipelineId?: number,
  statusId?: number,
): BlockingRequiredFieldReport[] {
  const blockers: BlockingRequiredFieldReport[] = [];

  for (const field of fields) {
    if (field.is_required) {
      blockers.push({
        id: field.id,
        name: field.name,
        type: field.type,
        code: field.code,
        reason: "Campo marcado como obrigatório globalmente (is_required=true).",
      });
      continue;
    }

    if (field.required_statuses && field.required_statuses.length > 0) {
      const matching = field.required_statuses.find((rule) => {
        if (pipelineId && statusId) {
          return rule.pipeline_id === pipelineId && rule.status_id === statusId;
        }
        if (pipelineId) {
          return rule.pipeline_id === pipelineId;
        }
        return true;
      });

      if (matching) {
        blockers.push({
          id: field.id,
          name: field.name,
          type: field.type,
          code: field.code,
          reason: `Campo obrigatório no funil ${matching.pipeline_id}, etapa ${matching.status_id}.`,
        });
      }
    }
  }

  return blockers;
}
