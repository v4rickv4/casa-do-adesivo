import { describe, expect, it } from "vitest";
import { NextRequest } from "next/server";
import { POST } from "@/app/api/leads/route";
import { createSampleSubmissionPayload } from "../fixtures";

function buildRequest(body: unknown, ip = "203.0.113.10") {
  return new NextRequest("http://localhost:3000/api/leads", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-forwarded-for": ip,
    },
    body: JSON.stringify(body),
  });
}

describe("POST /api/leads Route Handler", () => {
  it("accepts a valid submission in development mock mode and never exposes internal CRM IDs", async () => {
    const payload = createSampleSubmissionPayload();
    const res = await POST(buildRequest(payload, "203.0.113.11"));
    const json = (await res.json()) as Record<string, unknown>;

    expect(res.status).toBe(200);
    expect(json.success).toBe(true);
    expect(json.mode).toBe("development_mock");
    expect(String(json.protocol)).toMatch(/^CDA-\d{8}-/);
    expect(json.leadId).toBeUndefined();
    expect(json.contactId).toBeUndefined();
    expect(json.accessToken).toBeUndefined();
  });

  it("rejects honeypot-filled spam requests", async () => {
    const payload = createSampleSubmissionPayload({
      websiteUrl: "https://spam-bot.example",
    });
    const res = await POST(buildRequest(payload, "203.0.113.12"));
    const json = (await res.json()) as Record<string, unknown>;

    expect(res.status).toBe(400);
    expect(json.success).toBe(false);
    expect(json.code).toBe("SPAM_REJECTED");
  });

  it("returns 422 on missing required fields", async () => {
    const payload = createSampleSubmissionPayload({
      fullName: "",
      contactAuthorization: false,
    });
    const res = await POST(buildRequest(payload, "203.0.113.13"));
    const json = (await res.json()) as Record<string, unknown>;

    expect(res.status).toBe(422);
    expect(json.success).toBe(false);
    expect(json.code).toBe("VALIDATION_ERROR");
  });
});
