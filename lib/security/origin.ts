import type { NextRequest } from "next/server";

export function getClientIp(request: NextRequest): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  const realIp = request.headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;
  return "127.0.0.1";
}

/**
 * Validates request origin against configured APP_URL and host header
 * to prevent unauthorized cross-origin submissions.
 */
export function isAllowedRequestOrigin(request: NextRequest): boolean {
  const origin = request.headers.get("origin");
  const referer = request.headers.get("referer");
  const host = request.headers.get("host");
  const appUrl = process.env.APP_URL?.trim();

  // Same-origin non-browser or test requests without Origin/Referer
  if (!origin && !referer) {
    return process.env.APP_ENV !== "production";
  }

  const allowedHosts = new Set<string>();
  if (host) allowedHosts.add(host.toLowerCase());
  if (appUrl) {
    try {
      allowedHosts.add(new URL(appUrl).host.toLowerCase());
    } catch {
      // ignore invalid APP_URL
    }
  }
  if (process.env.VERCEL_URL) {
    allowedHosts.add(process.env.VERCEL_URL.toLowerCase());
  }

  const checkUrlHost = (rawUrl: string): boolean => {
    try {
      const parsed = new URL(rawUrl);
      return allowedHosts.has(parsed.host.toLowerCase());
    } catch {
      return false;
    }
  };

  if (origin) return checkUrlHost(origin);
  if (referer) return checkUrlHost(referer);
  return false;
}

/**
 * Verifies Cloudflare Turnstile token when TURNSTILE_SECRET_KEY is configured.
 */
export async function verifyTurnstileToken(
  token: string | undefined,
  remoteIp?: string,
): Promise<{ valid: boolean; reason?: string }> {
  const secret = process.env.TURNSTILE_SECRET_KEY?.trim();
  if (!secret) {
    return { valid: true };
  }

  if (!token) {
    return { valid: false, reason: "Verificação anti-bot obrigatória." };
  }

  try {
    const body = new URLSearchParams({
      secret,
      response: token,
    });
    if (remoteIp) {
      body.set("remoteip", remoteIp);
    }

    const res = await fetch(
      "https://challenges.cloudflare.com/turnstile/v0/siteverify",
      {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: body.toString(),
        signal: AbortSignal.timeout(5000),
      },
    );

    if (!res.ok) {
      return { valid: false, reason: "Falha ao validar verificação anti-bot." };
    }

    const data = (await res.json()) as { success?: boolean };
    return data.success
      ? { valid: true }
      : { valid: false, reason: "Verificação anti-bot recusada." };
  } catch {
    return { valid: false, reason: "Tempo esgotado na verificação anti-bot." };
  }
}
