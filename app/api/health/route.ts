import { NextResponse } from "next/server";
import { brandConfig } from "@/config/brand.config";
import {
  getKommoRuntimeConfig,
  hasCompleteProductionKommoConfig,
} from "@/lib/kommo/leads";

export async function GET() {
  const cfg = getKommoRuntimeConfig();
  const prodStatus = hasCompleteProductionKommoConfig(cfg);

  return NextResponse.json(
    {
      status: "ok",
      service: brandConfig.clientKey,
      formVersion: brandConfig.formVersion,
      environment: cfg.appEnv,
      kommoReady: prodStatus.ready,
      mode:
        cfg.subdomain && cfg.accessToken
          ? "kommo_configured"
          : "development_mock",
      timestamp: new Date().toISOString(),
    },
    { status: 200 },
  );
}
