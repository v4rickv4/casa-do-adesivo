import type {
  KommoCompany,
  KommoContact,
  KommoCustomFieldDefinition,
  KommoEntityType,
  KommoLead,
  KommoPipeline,
  KommoUser,
} from "@/types/kommo";

export class KommoApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly details?: unknown;
  readonly isTimeout: boolean;

  constructor(
    message: string,
    options: {
      status: number;
      code: string;
      details?: unknown;
      isTimeout?: boolean;
    },
  ) {
    super(message);
    this.name = "KommoApiError";
    this.status = options.status;
    this.code = options.code;
    this.details = options.details;
    this.isTimeout = options.isTimeout ?? false;
  }
}

export interface KommoClientConfig {
  subdomain: string;
  accessToken: string;
  timeoutMs?: number;
  minIntervalMs?: number;
  fetchImpl?: typeof fetch;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export class KommoClient {
  private readonly baseUrl: string;
  private readonly accessToken: string;
  private readonly timeoutMs: number;
  private readonly minIntervalMs: number;
  private readonly fetchImpl: typeof fetch;
  private lastRequestAt = 0;

  constructor(config: KommoClientConfig) {
    const cleanSubdomain = config.subdomain
      .trim()
      .replace(/^https?:\/\//, "")
      .replace(/\.kommo\.com.*$/, "");

    if (!cleanSubdomain) {
      throw new Error("KOMMO_SUBDOMAIN não configurado.");
    }
    if (!config.accessToken.trim()) {
      throw new Error("KOMMO_ACCESS_TOKEN não configurado.");
    }

    this.baseUrl = `https://${cleanSubdomain}.kommo.com/api/v4`;
    this.accessToken = config.accessToken.trim();
    this.timeoutMs = config.timeoutMs ?? 10_000;
    this.minIntervalMs = config.minIntervalMs ?? 160; // ~6 req/s (below Kommo's 7 req/s limit)
    this.fetchImpl = config.fetchImpl ?? fetch;
  }

  private async throttle(): Promise<void> {
    if (this.minIntervalMs <= 0) return;
    const now = Date.now();
    const elapsed = now - this.lastRequestAt;
    if (elapsed < this.minIntervalMs) {
      await sleep(this.minIntervalMs - elapsed);
    }
    this.lastRequestAt = Date.now();
  }

  /**
   * Executes an authenticated HTTP request against Kommo API v4.
   * Only retries GET requests on transient 429/5xx errors; never blindly retries POST mutations.
   */
  async request<T>(
    method: "GET" | "POST" | "PATCH",
    path: string,
    options: {
      query?: Record<string, string | number | undefined>;
      body?: unknown;
      allowRetry?: boolean;
    } = {},
  ): Promise<T> {
    const url = new URL(`${this.baseUrl}${path}`);
    if (options.query) {
      for (const [key, value] of Object.entries(options.query)) {
        if (value !== undefined && value !== "") {
          url.searchParams.set(key, String(value));
        }
      }
    }

    const canRetry = options.allowRetry ?? method === "GET";
    const maxAttempts = canRetry ? 3 : 1;

    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      await this.throttle();

      let response: Response;
      try {
        response = await this.fetchImpl(url.toString(), {
          method,
          headers: {
            Authorization: `Bearer ${this.accessToken}`,
            Accept: "application/hal+json",
            "Content-Type": "application/json",
          },
          body:
            options.body !== undefined ? JSON.stringify(options.body) : undefined,
          signal: AbortSignal.timeout(this.timeoutMs),
        });
      } catch (err) {
        const isTimeout =
          err instanceof Error &&
          (err.name === "TimeoutError" || err.name === "AbortError");
        if (canRetry && attempt < maxAttempts) {
          await sleep(350 * attempt);
          continue;
        }
        throw new KommoApiError(
          isTimeout
            ? "Tempo limite excedido na comunicação com o Kommo."
            : "Falha de rede ao comunicar com o Kommo.",
          {
            status: isTimeout ? 504 : 502,
            code: isTimeout ? "KOMMO_TIMEOUT" : "KOMMO_NETWORK_ERROR",
            isTimeout,
          },
        );
      }

      if (response.status === 204) {
        return {} as T;
      }

      let parsedBody: unknown = null;
      const text = await response.text();
      if (text) {
        try {
          parsedBody = JSON.parse(text);
        } catch {
          parsedBody = text;
        }
      }

      if (response.ok) {
        return parsedBody as T;
      }

      if (response.status === 401 || response.status === 403) {
        throw new KommoApiError("Falha de autenticação ou permissão no Kommo.", {
          status: response.status,
          code: "KOMMO_AUTH_ERROR",
          details: parsedBody,
        });
      }

      if (response.status === 429) {
        const retryAfter = Number(response.headers.get("retry-after") || "1");
        if (canRetry && attempt < maxAttempts) {
          await sleep(Math.min(5000, Math.max(500, retryAfter * 1000)));
          continue;
        }
        throw new KommoApiError("Limite de requisições do Kommo atingido.", {
          status: 429,
          code: "KOMMO_RATE_LIMIT",
          details: parsedBody,
        });
      }

      if (response.status >= 500 && canRetry && attempt < maxAttempts) {
        await sleep(400 * attempt);
        continue;
      }

      throw new KommoApiError(
        `Erro na API do Kommo (HTTP ${response.status}).`,
        {
          status: response.status,
          code:
            response.status >= 500 ? "KOMMO_UPSTREAM_ERROR" : "KOMMO_BAD_REQUEST",
          details: parsedBody,
        },
      );
    }

    throw new KommoApiError("Erro inesperado no cliente Kommo.", {
      status: 500,
      code: "KOMMO_UNKNOWN",
    });
  }

  async getAccount(): Promise<{
    id: number;
    name: string;
    subdomain: string;
    country?: string;
    currency?: string;
  }> {
    return this.request("GET", "/account");
  }

  async getPipelines(): Promise<KommoPipeline[]> {
    const res = await this.request<{
      _embedded?: { pipelines?: KommoPipeline[] };
    }>("GET", "/leads/pipelines");
    return res._embedded?.pipelines ?? [];
  }

  async getWebhooks(): Promise<
    Array<{
      id: number;
      destination: string;
      settings: string[];
      disabled?: boolean;
    }>
  > {
    const res = await this.request<{
      _embedded?: {
        webhooks?: Array<{
          id: number;
          destination: string;
          settings: string[];
          disabled?: boolean;
        }>;
      };
    }>("GET", "/webhooks");
    return res._embedded?.webhooks ?? [];
  }

  async getUsers(): Promise<KommoUser[]> {
    const allUsers: KommoUser[] = [];
    let page = 1;
    while (page <= 10) {
      const res = await this.request<{
        _embedded?: { users?: KommoUser[] };
        _links?: { next?: unknown };
      }>("GET", "/users", { query: { page, limit: 250 } });
      const users = res._embedded?.users ?? [];
      allUsers.push(...users);
      if (!res._links?.next || users.length === 0) break;
      page += 1;
    }
    return allUsers;
  }

  async getCustomFields(
    entity: KommoEntityType,
  ): Promise<KommoCustomFieldDefinition[]> {
    const allFields: KommoCustomFieldDefinition[] = [];
    let page = 1;
    while (page <= 20) {
      const res = await this.request<{
        _embedded?: { custom_fields?: KommoCustomFieldDefinition[] };
        _links?: { next?: unknown };
      }>("GET", `/${entity}/custom_fields`, { query: { page, limit: 250 } });
      const items = res._embedded?.custom_fields ?? [];
      allFields.push(...items);
      if (!res._links?.next || items.length === 0) break;
      page += 1;
    }
    return allFields;
  }

  async getContacts(params: {
    query?: string;
    limit?: number;
    page?: number;
    with?: string;
  } = {}): Promise<KommoContact[]> {
    const res = await this.request<{
      _embedded?: { contacts?: KommoContact[] };
    }>("GET", "/contacts", {
      query: {
        query: params.query,
        limit: params.limit ?? 50,
        page: params.page ?? 1,
        with: params.with,
      },
    });
    return res._embedded?.contacts ?? [];
  }

  async createContacts(
    contacts: Array<Record<string, unknown>>,
  ): Promise<KommoContact[]> {
    const res = await this.request<{
      _embedded?: { contacts?: KommoContact[] };
    }>("POST", "/contacts", { body: contacts, allowRetry: false });
    return res._embedded?.contacts ?? [];
  }

  async updateContact(
    contactId: number,
    payload: Record<string, unknown>,
  ): Promise<KommoContact> {
    return this.request<KommoContact>("PATCH", `/contacts/${contactId}`, {
      body: payload,
      allowRetry: false,
    });
  }

  async getCompanies(params: {
    query?: string;
    limit?: number;
    page?: number;
  } = {}): Promise<KommoCompany[]> {
    const res = await this.request<{
      _embedded?: { companies?: KommoCompany[] };
    }>("GET", "/companies", {
      query: {
        query: params.query,
        limit: params.limit ?? 50,
        page: params.page ?? 1,
      },
    });
    return res._embedded?.companies ?? [];
  }

  async createCompanies(
    companies: Array<Record<string, unknown>>,
  ): Promise<KommoCompany[]> {
    const res = await this.request<{
      _embedded?: { companies?: KommoCompany[] };
    }>("POST", "/companies", { body: companies, allowRetry: false });
    return res._embedded?.companies ?? [];
  }

  async getLeads(params: {
    query?: string;
    limit?: number;
    page?: number;
    with?: string;
  } = {}): Promise<KommoLead[]> {
    const res = await this.request<{
      _embedded?: { leads?: KommoLead[] };
    }>("GET", "/leads", {
      query: {
        query: params.query,
        limit: params.limit ?? 50,
        page: params.page ?? 1,
        with: params.with,
      },
    });
    return res._embedded?.leads ?? [];
  }

  async getLeadById(
    id: number,
    withParam = "contacts,companies",
  ): Promise<KommoLead> {
    return this.request<KommoLead>("GET", `/leads/${id}`, {
      query: { with: withParam },
    });
  }

  async getLeadNotes(leadId: number): Promise<
    Array<{
      id: number;
      entity_id: number;
      note_type: string;
      params?: { text?: string };
      created_at?: number;
    }>
  > {
    const res = await this.request<{
      _embedded?: {
        notes?: Array<{
          id: number;
          entity_id: number;
          note_type: string;
          params?: { text?: string };
          created_at?: number;
        }>;
      };
    }>("GET", `/leads/${leadId}/notes`, { query: { limit: 50 } });
    return res._embedded?.notes ?? [];
  }

  async getContactById(id: number): Promise<KommoContact> {
    return this.request<KommoContact>("GET", `/contacts/${id}`);
  }

  async getCompanyById(id: number): Promise<KommoCompany> {
    return this.request<KommoCompany>("GET", `/companies/${id}`);
  }

  async createLeads(
    leads: Array<Record<string, unknown>>,
  ): Promise<KommoLead[]> {
    const res = await this.request<{
      _embedded?: { leads?: KommoLead[] };
    }>("POST", "/leads", { body: leads, allowRetry: false });
    return res._embedded?.leads ?? [];
  }

  async createComplexLeads(
    leads: Array<Record<string, unknown>>,
  ): Promise<Array<{ id: number; contact_id?: number; company_id?: number; merged?: boolean }>> {
    return this.request("POST", "/leads/complex", {
      body: leads,
      allowRetry: false,
    });
  }

  async createLeadNotes(
    notes: Array<{
      entity_id: number;
      note_type: "common";
      params: { text: string };
    }>,
  ): Promise<Array<{ id: number; entity_id: number }>> {
    const res = await this.request<{
      _embedded?: { notes?: Array<{ id: number; entity_id: number }> };
    }>("POST", "/leads/notes", { body: notes, allowRetry: false });
    return res._embedded?.notes ?? [];
  }
}

export function createKommoClientFromEnv(
  fetchImpl?: typeof fetch,
): KommoClient | null {
  const subdomain = process.env.KOMMO_SUBDOMAIN?.trim();
  const accessToken = process.env.KOMMO_ACCESS_TOKEN?.trim();
  if (!subdomain || !accessToken) {
    return null;
  }
  return new KommoClient({ subdomain, accessToken, fetchImpl });
}
