import { beforeEach, describe, expect, it, vi } from "vitest";
import { KommoApiError, KommoClient } from "@/lib/kommo/client";
import { clearTrackingFieldsCache } from "@/lib/kommo/fields";
import {
  clearSubmissionMemoryCache,
  processLeadSubmissionToKommo,
  type KommoRuntimeConfig,
} from "@/lib/kommo/leads";
import {
  SAMPLE_LEAD_CUSTOM_FIELDS_RESPONSE,
  createSampleSubmissionPayload,
} from "../fixtures";

function jsonResponse(
  body: unknown,
  status = 200,
  headers?: Record<string, string>,
) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json", ...headers },
  });
}

const prodConfig: KommoRuntimeConfig = {
  appEnv: "production",
  subdomain: "casadoadesivo",
  accessToken: "secret-test-token",
  pipelineId: 100,
  statusId: 200,
  responsibleUserId: 300,
};

describe("Kommo Client & Lead Orchestration (Mocked HTTP)", () => {
  beforeEach(() => {
    clearSubmissionMemoryCache();
    clearTrackingFieldsCache();
  });

  it("creates contact with PHONE, EMAIL, and POSITION, fills Origem (498284) & UTMs, and posts simplified note", async () => {
    const calls: Array<{ url: string; method: string; body?: unknown }> = [];

    const mockFetch = vi.fn(
      async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input);
        const method = init?.method || "GET";
        const body = init?.body ? JSON.parse(String(init.body)) : undefined;
        calls.push({ url, method, body });

        if (url.includes("/api/v4/leads/custom_fields") && method === "GET") {
          return jsonResponse({
            _embedded: { custom_fields: SAMPLE_LEAD_CUSTOM_FIELDS_RESPONSE },
          });
        }
        if (url.includes("/api/v4/contacts?") && method === "GET") {
          return jsonResponse({ _embedded: { contacts: [] } });
        }
        if (url.endsWith("/api/v4/contacts") && method === "POST") {
          return jsonResponse({
            _embedded: { contacts: [{ id: 501, name: "João Silva" }] },
          });
        }
        if (url.includes("/api/v4/companies?") && method === "GET") {
          return jsonResponse({ _embedded: { companies: [] } });
        }
        if (url.endsWith("/api/v4/companies") && method === "POST") {
          return jsonResponse({
            _embedded: {
              companies: [{ id: 601, name: "Logística Rápida Ltda" }],
            },
          });
        }
        if (url.endsWith("/api/v4/leads") && method === "POST") {
          return jsonResponse({
            _embedded: { leads: [{ id: 701, name: "Lead" }] },
          });
        }
        if (url.endsWith("/api/v4/leads/notes") && method === "POST") {
          return jsonResponse({
            _embedded: { notes: [{ id: 801, entity_id: 701 }] },
          });
        }
        return jsonResponse({}, 404);
      },
    );

    const client = new KommoClient({
      subdomain: "casadoadesivo",
      accessToken: "secret-test-token",
      minIntervalMs: 0,
      fetchImpl: mockFetch as unknown as typeof fetch,
    });

    const result = await processLeadSubmissionToKommo(
      createSampleSubmissionPayload(),
      { client, runtimeConfig: prodConfig, skipTrackingCache: true },
    );

    expect(result).toEqual({
      leadId: 701,
      contactId: 501,
      companyId: 601,
      recovered: false,
      contactReused: false,
      noteCreated: true,
      noteError: undefined,
      trackingFieldsMapped: [
        "UTM_SOURCE",
        "UTM_MEDIUM",
        "UTM_CAMPAIGN",
        "REFERRER",
        "GCLID",
      ],
      mode: "production",
    });

    const contactPost = calls.find(
      (c) => c.url.endsWith("/api/v4/contacts") && c.method === "POST",
    );
    const contactBody = (contactPost?.body as Array<Record<string, unknown>>)[0];
    expect(contactBody.custom_fields_values).toEqual([
      {
        field_code: "PHONE",
        values: [{ value: "+5511999887766", enum_code: "WORK" }],
      },
      {
        field_code: "EMAIL",
        values: [{ value: "joao@logisticarapida.com.br", enum_code: "WORK" }],
      },
      {
        field_code: "POSITION",
        values: [{ value: "Gerente de Frota" }],
      },
    ]);

    const leadPost = calls.find(
      (c) => c.url.endsWith("/api/v4/leads") && c.method === "POST",
    );
    const createdLeadPayload = (
      leadPost?.body as Array<Record<string, unknown>>
    )[0];
    expect(createdLeadPayload.price).toBeUndefined();
    expect(createdLeadPayload.pipeline_id).toBe(100);
    expect(createdLeadPayload.status_id).toBe(200);
    expect(createdLeadPayload.custom_fields_values).toEqual([
      { field_id: 495684, values: [{ value: "google" }] },
      { field_id: 495680, values: [{ value: "cpc" }] },
      { field_id: 495682, values: [{ value: "frota_2026" }] },
      { field_id: 495690, values: [{ value: "https://www.google.com/" }] },
      { field_id: 495694, values: [{ value: "gclid_abc_123" }] },
      { field_id: 498284, values: [{ enum_id: 368702 }] },
    ]);

    const notePost = calls.find(
      (c) => c.url.endsWith("/api/v4/leads/notes") && c.method === "POST",
    );
    const noteBody = (notePost?.body as Array<Record<string, unknown>>)[0];
    expect(noteBody.entity_id).toBe(701);
    expect(noteBody.note_type).toBe("common");
    expect(String((noteBody.params as { text: string }).text)).toContain(
      "NOVA QUALIFICAÇÃO — CASA DO ADESIVO",
    );
    expect(String((noteBody.params as { text: string }).text)).not.toContain(
      "gclid_abc_123",
    );
  });

  it("reuses existing contact matched by E.164 phone and skips company when PF/blank", async () => {
    const mockFetch = vi.fn(
      async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input);
        const method = init?.method || "GET";

        if (url.includes("/api/v4/leads/custom_fields") && method === "GET") {
          return jsonResponse({ _embedded: { custom_fields: [] } });
        }
        if (url.includes("/api/v4/contacts?") && method === "GET") {
          return jsonResponse({
            _embedded: {
              contacts: [
                {
                  id: 555,
                  name: "João Silva",
                  custom_fields_values: [
                    {
                      field_code: "PHONE",
                      values: [{ value: "+5511999887766" }],
                    },
                    {
                      field_code: "EMAIL",
                      values: [{ value: "joao@logisticarapida.com.br" }],
                    },
                    {
                      field_code: "POSITION",
                      values: [{ value: "Gerente de Frota" }],
                    },
                  ],
                },
              ],
            },
          });
        }
        if (url.endsWith("/api/v4/contacts") && method === "POST") {
          throw new Error("Should not create duplicate contact");
        }
        if (url.includes("/api/v4/companies")) {
          throw new Error("Should not create fictitious company");
        }
        if (url.endsWith("/api/v4/leads") && method === "POST") {
          return jsonResponse({ _embedded: { leads: [{ id: 702 }] } });
        }
        if (url.endsWith("/api/v4/leads/notes") && method === "POST") {
          return jsonResponse({
            _embedded: { notes: [{ id: 802, entity_id: 702 }] },
          });
        }
        return jsonResponse({}, 404);
      },
    );

    const client = new KommoClient({
      subdomain: "casadoadesivo",
      accessToken: "token",
      minIntervalMs: 0,
      fetchImpl: mockFetch as unknown as typeof fetch,
    });

    const result = await processLeadSubmissionToKommo(
      createSampleSubmissionPayload({ company: "", segment: "Pessoa física" }),
      { client, runtimeConfig: prodConfig, skipTrackingCache: true },
    );

    expect(result.contactId).toBe(555);
    expect(result.contactReused).toBe(true);
    expect(result.companyId).toBeUndefined();
  });

  it("creates a new contact instead of reusing an email-matched contact that holds a different WhatsApp number", async () => {
    const calls: Array<{ url: string; method: string; body?: unknown }> = [];

    const mockFetch = vi.fn(
      async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input);
        const method = init?.method || "GET";
        const body = init?.body ? JSON.parse(String(init.body)) : undefined;
        calls.push({ url, method, body });

        if (url.includes("/api/v4/leads/custom_fields") && method === "GET") {
          return jsonResponse({ _embedded: { custom_fields: [] } });
        }
        if (url.includes("/api/v4/contacts?") && method === "GET") {
          if (url.includes("joao%40logisticarapida.com.br")) {
            // Existing contact has matching email, but a DIFFERENT phone (+55 51 8042-3504)
            return jsonResponse({
              _embedded: {
                contacts: [
                  {
                    id: 4837654,
                    name: "Contato Antigo",
                    custom_fields_values: [
                      {
                        field_code: "PHONE",
                        values: [{ value: "+55 51 8042-3504" }],
                      },
                      {
                        field_code: "EMAIL",
                        values: [{ value: "joao@logisticarapida.com.br" }],
                      },
                    ],
                  },
                ],
              },
            });
          }
          return jsonResponse({ _embedded: { contacts: [] } });
        }
        if (url.endsWith("/api/v4/contacts") && method === "POST") {
          return jsonResponse({
            _embedded: { contacts: [{ id: 1199999, name: "João Silva" }] },
          });
        }
        if (url.includes("/api/v4/contacts/") && method === "PATCH") {
          throw new Error("Must NEVER overwrite existing contact with conflicting phone");
        }
        if (url.includes("/api/v4/companies?") && method === "GET") {
          return jsonResponse({
            _embedded: {
              companies: [{ id: 601, name: "Logística Rápida Ltda" }],
            },
          });
        }
        if (url.endsWith("/api/v4/leads") && method === "POST") {
          return jsonResponse({ _embedded: { leads: [{ id: 703 }] } });
        }
        if (url.endsWith("/api/v4/leads/notes") && method === "POST") {
          return jsonResponse({
            _embedded: { notes: [{ id: 803, entity_id: 703 }] },
          });
        }
        return jsonResponse({}, 404);
      },
    );

    const client = new KommoClient({
      subdomain: "casadoadesivo",
      accessToken: "token",
      minIntervalMs: 0,
      fetchImpl: mockFetch as unknown as typeof fetch,
    });

    const result = await processLeadSubmissionToKommo(
      createSampleSubmissionPayload(),
      { client, runtimeConfig: prodConfig, skipTrackingCache: true },
    );

    expect(result.contactId).toBe(1199999);
    expect(result.contactReused).toBe(false);
  });

  it("recovers partial note failure via recoveryToken across simulated cold starts without recreating the lead", async () => {
    let leadPostCount = 0;
    let noteAttempts = 0;

    const mockFetch = vi.fn(
      async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input);
        const method = init?.method || "GET";

        if (url.includes("/api/v4/leads/custom_fields") && method === "GET") {
          return jsonResponse({ _embedded: { custom_fields: [] } });
        }
        if (url.includes("/api/v4/contacts?") && method === "GET") {
          return jsonResponse({
            _embedded: {
              contacts: [
                {
                  id: 501,
                  custom_fields_values: [
                    {
                      field_code: "PHONE",
                      values: [{ value: "+5511999887766" }],
                    },
                  ],
                },
              ],
            },
          });
        }
        if (url.includes("/api/v4/companies?") && method === "GET") {
          return jsonResponse({
            _embedded: {
              companies: [{ id: 601, name: "Logística Rápida Ltda" }],
            },
          });
        }
        if (url.endsWith("/api/v4/leads") && method === "POST") {
          leadPostCount += 1;
          return jsonResponse({ _embedded: { leads: [{ id: 750 }] } });
        }
        if (url.endsWith("/api/v4/leads/notes") && method === "POST") {
          noteAttempts += 1;
          if (noteAttempts === 1) {
            return jsonResponse({ detail: "Temporary note error" }, 500);
          }
          const parsedBody = JSON.parse(String(init?.body)) as Array<{
            entity_id: number;
          }>;
          expect(parsedBody[0].entity_id).toBe(750);
          return jsonResponse({
            _embedded: { notes: [{ id: 850, entity_id: 750 }] },
          });
        }
        return jsonResponse({}, 404);
      },
    );

    const client = new KommoClient({
      subdomain: "casadoadesivo",
      accessToken: "secret-test-token",
      minIntervalMs: 0,
      fetchImpl: mockFetch as unknown as typeof fetch,
    });

    const attempt1 = await processLeadSubmissionToKommo(
      createSampleSubmissionPayload(),
      { client, runtimeConfig: prodConfig, skipTrackingCache: true },
    );

    expect(leadPostCount).toBe(1);
    expect(attempt1.leadId).toBe(750);
    expect(attempt1.noteCreated).toBe(false);
    expect(attempt1.recoveryToken).toBeTruthy();

    clearSubmissionMemoryCache();
    const payloadRetry = createSampleSubmissionPayload();
    payloadRetry.meta.recoveryToken = attempt1.recoveryToken;

    const attempt2 = await processLeadSubmissionToKommo(payloadRetry, {
      client,
      runtimeConfig: prodConfig,
      skipTrackingCache: true,
    });

    expect(leadPostCount).toBe(1);
    expect(noteAttempts).toBe(2);
    expect(attempt2.leadId).toBe(750);
    expect(attempt2.recovered).toBe(true);
    expect(attempt2.noteCreated).toBe(true);
  });

  it("recovers existing lead via optional technical submission_id field on duplicate or timeout", async () => {
    let leadChecks = 0;
    const mockFetch = vi.fn(
      async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input);
        const method = init?.method || "GET";
        if (url.includes("/api/v4/leads/custom_fields") && method === "GET") {
          return jsonResponse({ _embedded: { custom_fields: [] } });
        }
        if (url.includes("/api/v4/leads?") && method === "GET") {
          leadChecks += 1;
          if (leadChecks === 1) {
            return jsonResponse({ _embedded: { leads: [] } });
          }
          return jsonResponse({
            _embedded: {
              leads: [
                {
                  id: 777,
                  custom_fields_values: [
                    { field_id: 9090, values: [{ value: "sub_test_12345678" }] },
                  ],
                },
              ],
            },
          });
        }
        if (url.includes("/api/v4/contacts?") && method === "GET") {
          return jsonResponse({
            _embedded: {
              contacts: [
                {
                  id: 501,
                  custom_fields_values: [
                    {
                      field_code: "PHONE",
                      values: [{ value: "+5511999887766" }],
                    },
                  ],
                },
              ],
            },
          });
        }
        if (url.includes("/api/v4/companies?") && method === "GET") {
          return jsonResponse({
            _embedded: {
              companies: [{ id: 601, name: "Logística Rápida Ltda" }],
            },
          });
        }
        if (url.endsWith("/api/v4/leads") && method === "POST") {
          const err = new Error("Request timed out");
          err.name = "TimeoutError";
          throw err;
        }
        if (url.endsWith("/api/v4/leads/notes") && method === "POST") {
          return jsonResponse({
            _embedded: { notes: [{ id: 888, entity_id: 777 }] },
          });
        }
        return jsonResponse({}, 404);
      },
    );

    const client = new KommoClient({
      subdomain: "casadoadesivo",
      accessToken: "token",
      minIntervalMs: 0,
      fetchImpl: mockFetch as unknown as typeof fetch,
    });

    const result = await processLeadSubmissionToKommo(
      createSampleSubmissionPayload(),
      {
        client,
        runtimeConfig: { ...prodConfig, optionalSubmissionFieldId: 9090 },
        skipTrackingCache: true,
      },
    );

    expect(result.leadId).toBe(777);
    expect(result.recovered).toBe(true);
    expect(result.noteCreated).toBe(true);
  });

  it("throws typed errors on auth failure (401), rate limit (429), and API failure (500)", async () => {
    const client401 = new KommoClient({
      subdomain: "casadoadesivo",
      accessToken: "bad",
      minIntervalMs: 0,
      fetchImpl: vi.fn(async () =>
        jsonResponse({}, 401),
      ) as unknown as typeof fetch,
    });

    await expect(client401.getAccount()).rejects.toMatchObject({
      code: "KOMMO_AUTH_ERROR",
      status: 401,
    });

    const client429 = new KommoClient({
      subdomain: "casadoadesivo",
      accessToken: "token",
      minIntervalMs: 0,
      fetchImpl: vi.fn(async () =>
        jsonResponse({}, 429, { "retry-after": "0" }),
      ) as unknown as typeof fetch,
    });

    await expect(
      client429.request("POST", "/leads", { body: [], allowRetry: false }),
    ).rejects.toMatchObject({
      code: "KOMMO_RATE_LIMIT",
      status: 429,
    });

    const client500 = new KommoClient({
      subdomain: "casadoadesivo",
      accessToken: "token",
      minIntervalMs: 0,
      fetchImpl: vi.fn(async () =>
        jsonResponse({}, 500),
      ) as unknown as typeof fetch,
    });

    await expect(
      client500.request("POST", "/leads", { body: [], allowRetry: false }),
    ).rejects.toBeInstanceOf(KommoApiError);
  });

  it("blocks production submission when required Kommo env vars are missing, and simulates in development", async () => {
    await expect(
      processLeadSubmissionToKommo(createSampleSubmissionPayload(), {
        runtimeConfig: {
          appEnv: "production",
          subdomain: "",
          accessToken: "",
        },
      }),
    ).rejects.toMatchObject({
      code: "KOMMO_NOT_CONFIGURED",
      status: 503,
    });

    const devMock = await processLeadSubmissionToKommo(
      createSampleSubmissionPayload(),
      {
        runtimeConfig: {
          appEnv: "development",
          subdomain: "",
          accessToken: "",
        },
      },
    );

    expect(devMock.mode).toBe("development_mock");
  });
});
