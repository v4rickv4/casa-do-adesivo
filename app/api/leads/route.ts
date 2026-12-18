import { NextResponse, type NextRequest } from "next/server";
import { brandConfig } from "@/config/brand.config";
import { KommoApiError } from "@/lib/kommo/client";
import { processLeadSubmissionToKommo } from "@/lib/kommo/leads";
import { logSafe } from "@/lib/security/logger";
import {
  getClientIp,
  isAllowedRequestOrigin,
  verifyTurnstileToken,
} from "@/lib/security/origin";
import { checkRateLimit, hashClientIp } from "@/lib/security/rate-limit";
import { submissionPayloadSchema } from "@/lib/validation/form-schema";
import type {
  LeadSubmissionErrorResponse,
  LeadSubmissionResponse,
} from "@/types/form";

function generateProtocol(submissionId: string): string {
  const now = new Date();
  const yyyy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, "0");
  const dd = String(now.getDate()).padStart(2, "0");
  const suffix = submissionId
    .replace(/[^a-zA-Z0-9]/g, "")
    .slice(-6)
    .toUpperCase()
    .padStart(6, "0");
  return `CDA-${yyyy}${mm}${dd}-${suffix}`;
}

export async function POST(request: NextRequest) {
  if (!isAllowedRequestOrigin(request)) {
    return NextResponse.json<LeadSubmissionErrorResponse>(
      {
        success: false,
        code: "FORBIDDEN_ORIGIN",
        message: "Origem da requisição não autorizada.",
      },
      { status: 403 },
    );
  }

  const clientIp = getClientIp(request);
  const ipHash = hashClientIp(clientIp);
  const rate = checkRateLimit(`leads:${ipHash}`, {
    maxRequests: 12,
    windowMs: 60_000,
  });

  if (!rate.allowed) {
    return NextResponse.json<LeadSubmissionErrorResponse>(
      {
        success: false,
        code: "RATE_LIMITED",
        message:
          "Muitas tentativas em sequência. Aguarde alguns segundos e tente novamente.",
      },
      {
        status: 429,
        headers: {
          "Retry-After": String(rate.retryAfterSeconds),
        },
      },
    );
  }

  const contentLength = Number(request.headers.get("content-length") || "0");
  if (contentLength > 65_536) {
    return NextResponse.json<LeadSubmissionErrorResponse>(
      {
        success: false,
        code: "PAYLOAD_TOO_LARGE",
        message: "Tamanho da requisição excede o limite permitido.",
      },
      { status: 413 },
    );
  }

  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return NextResponse.json<LeadSubmissionErrorResponse>(
      {
        success: false,
        code: "INVALID_JSON",
        message: "Formato de requisição inválido.",
      },
      { status: 400 },
    );
  }

  const maybeForm = (rawBody as { form?: { websiteUrl?: unknown } })?.form;
  if (
    typeof maybeForm?.websiteUrl === "string" &&
    maybeForm.websiteUrl.trim().length > 0
  ) {
    logSafe("warn", "honeypot_triggered", { ipHash });
    return NextResponse.json<LeadSubmissionErrorResponse>(
      {
        success: false,
        code: "SPAM_REJECTED",
        message: "Não foi possível validar sua solicitação.",
      },
      { status: 400 },
    );
  }

  const parsed = submissionPayloadSchema.safeParse(rawBody);
  if (!parsed.success) {
    const fieldErrors: Record<string, string[]> = {};
    for (const issue of parsed.error.issues) {
      const pathKey = issue.path.join(".") || "form";
      if (!fieldErrors[pathKey]) fieldErrors[pathKey] = [];
      fieldErrors[pathKey].push(issue.message);
    }
    return NextResponse.json<LeadSubmissionErrorResponse>(
      {
        success: false,
        code: "VALIDATION_ERROR",
        message: "Verifique os campos obrigatórios antes de enviar.",
        fieldErrors,
      },
      { status: 422 },
    );
  }

  const turnstileCheck = await verifyTurnstileToken(
    parsed.data.meta.turnstileToken,
    clientIp,
  );
  if (!turnstileCheck.valid) {
    return NextResponse.json<LeadSubmissionErrorResponse>(
      {
        success: false,
        code: "BOT_VERIFICATION_FAILED",
        message:
          turnstileCheck.reason || "Falha na verificação de segurança.",
      },
      { status: 403 },
    );
  }

  try {
    const result = await processLeadSubmissionToKommo(
      parsed.data as unknown as import("@/types/form").LeadSubmissionPayload,
    );

    // Point 18: Do NOT confirm conversion unless BOTH the lead was created AND the qualification note was saved
    if (!result.noteCreated) {
      return NextResponse.json<LeadSubmissionErrorResponse>(
        {
          success: false,
          code: "KOMMO_NOTE_PARTIAL_FAILURE",
          message:
            "Seu atendimento foi iniciado, mas houve uma instabilidade ao registrar os detalhes da qualificação. Clique novamente em enviar para concluir sem duplicar seu cadastro.",
          ...(result.recoveryToken
            ? { recoveryToken: result.recoveryToken }
            : {}),
        },
        { status: 502 },
      );
    }

    const protocol = generateProtocol(parsed.data.meta.submissionId);

    logSafe("info", "lead_submission_completed", {
      submissionId: parsed.data.meta.submissionId,
      mode: result.mode,
      recovered: result.recovered,
      noteCreated: result.noteCreated,
      channel: parsed.data.tracking.effectiveChannel,
      trackingFieldsMappedCount: result.trackingFieldsMapped.length,
    });

    // Never expose internal Kommo leadId, contactId, or credentials to the frontend.
    return NextResponse.json<LeadSubmissionResponse>(
      {
        success: true,
        mode: result.mode,
        protocol,
        clientName: parsed.data.form.fullName,
        submissionId: parsed.data.meta.submissionId,
        eventId: parsed.data.meta.eventId,
        recovered: result.recovered,
        noteCreated: result.noteCreated,
        nextSteps: [...brandConfig.confirmation.nextSteps],
      },
      { status: 200 },
    );
  } catch (err) {
    if (err instanceof KommoApiError) {
      logSafe("error", "kommo_submission_failed", {
        submissionId: parsed.data.meta.submissionId,
        code: err.code,
        status: err.status,
        isTimeout: err.isTimeout,
      });

      const clientStatus =
        err.status === 429
          ? 429
          : err.isTimeout
            ? 504
            : err.status === 503
              ? 503
              : 502;

      return NextResponse.json<LeadSubmissionErrorResponse>(
        {
          success: false,
          code: err.code,
          message:
            "Não foi possível concluir o envio para nosso sistema agora. Seus dados foram preservados; tente novamente em instantes.",
        },
        { status: clientStatus },
      );
    }

    logSafe("error", "unexpected_submission_error", {
      submissionId: parsed.data.meta.submissionId,
    });

    return NextResponse.json<LeadSubmissionErrorResponse>(
      {
        success: false,
        code: "INTERNAL_ERROR",
        message:
          "Ocorreu um erro inesperado ao processar sua solicitação. Tente novamente.",
      },
      { status: 500 },
    );
  }
}
