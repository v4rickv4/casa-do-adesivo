export type KommoEntityType = "leads" | "contacts" | "companies";

export type KommoFieldType =
  | "text"
  | "textarea"
  | "numeric"
  | "checkbox"
  | "select"
  | "multiselect"
  | "date"
  | "date_time"
  | "url"
  | "multitext"
  | "tracking_data";

export interface KommoEnumOption {
  id: number;
  value: string;
  sort?: number;
}

export interface KommoRequiredStatus {
  status_id: number;
  pipeline_id: number;
}

export interface KommoCustomFieldDefinition {
  id: number;
  name: string;
  type: KommoFieldType | string;
  code?: string | null;
  sort?: number;
  entity_type?: KommoEntityType;
  group_id?: string | null;
  enums?: KommoEnumOption[] | null;
  is_api_only?: boolean;
  is_required?: boolean;
  required_statuses?: KommoRequiredStatus[];
}

export interface KommoCustomFieldValueEntry {
  value?: string | number | boolean;
  enum_id?: number;
  enum_code?: string;
}

export interface KommoCustomFieldValuePayload {
  field_id?: number;
  field_code?: string;
  values: KommoCustomFieldValueEntry[];
}

export interface KommoContact {
  id: number;
  name: string;
  first_name?: string;
  last_name?: string;
  responsible_user_id?: number;
  custom_fields_values?: KommoCustomFieldValuePayload[] | null;
  _embedded?: {
    companies?: Array<{ id: number }>;
    leads?: Array<{ id: number }>;
  };
}

export interface KommoCompany {
  id: number;
  name: string;
  responsible_user_id?: number;
  custom_fields_values?: KommoCustomFieldValuePayload[] | null;
}

export interface KommoLead {
  id: number;
  name: string;
  price?: number;
  responsible_user_id?: number;
  pipeline_id?: number;
  status_id?: number;
  created_at?: number;
  updated_at?: number;
  custom_fields_values?: KommoCustomFieldValuePayload[] | null;
  _embedded?: {
    tags?: Array<{ id?: number; name: string }>;
    contacts?: Array<{ id: number; is_main?: boolean }>;
    companies?: Array<{ id: number }>;
  };
}

export interface KommoPipelineStatus {
  id: number;
  name: string;
  sort: number;
  is_editable: boolean;
  pipeline_id: number;
  color: string;
  type: number;
}

export interface KommoPipeline {
  id: number;
  name: string;
  sort: number;
  is_main: boolean;
  is_unsorted_on: boolean;
  is_archive: boolean;
  _embedded?: {
    statuses: KommoPipelineStatus[];
  };
}

export interface KommoUser {
  id: number;
  name: string;
  email: string;
  lang: string;
  rights?: Record<string, unknown>;
}

export interface KommoTrackingFieldDescriptor {
  id: number;
  name: string;
  code: string;
  type: string;
}

export interface KommoLeadSyncResult {
  leadId: number;
  contactId: number;
  companyId?: number;
  recovered: boolean;
  contactReused: boolean;
  noteCreated: boolean;
  noteError?: string;
  recoveryToken?: string;
  trackingFieldsMapped: string[];
  mode: "production" | "development_mock";
}
