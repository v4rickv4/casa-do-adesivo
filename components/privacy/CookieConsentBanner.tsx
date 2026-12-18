"use client";

import Link from "next/link";
import { useState, useSyncExternalStore } from "react";
import { ShieldCheck, SlidersHorizontal, X } from "lucide-react";
import { getPublicBrandEnv } from "@/config/brand.config";
import { captureBrowserAttribution } from "@/lib/tracking/attribution";
import {
  buildConsentState,
  persistConsentState,
  readStoredConsent,
} from "@/lib/tracking/consent";
import type { ConsentState } from "@/types/tracking";

const consentListeners = new Set<() => void>();

function subscribeConsent(callback: () => void) {
  consentListeners.add(callback);
  return () => {
    consentListeners.delete(callback);
  };
}

function notifyConsentListeners() {
  for (const listener of consentListeners) {
    listener();
  }
}

let cachedRawConsent: string | null = null;
let cachedConsentObj: ConsentState | null = null;

function getConsentSnapshot(): ConsentState | null {
  if (typeof window === "undefined") return null;
  const parsed = readStoredConsent();
  const serialized = JSON.stringify(parsed);
  if (serialized !== cachedRawConsent) {
    cachedRawConsent = serialized;
    cachedConsentObj = parsed;
  }
  return cachedConsentObj;
}

export function CookieConsentBanner() {
  const consent = useSyncExternalStore(
    subscribeConsent,
    getConsentSnapshot,
    () => null,
  );
  const [showCustomize, setShowCustomize] = useState(false);
  const [analyticsDraft, setAnalyticsDraft] = useState<boolean | null>(null);
  const [adsDraft, setAdsDraft] = useState<boolean | null>(null);

  const { privacyPolicyUrl } = getPublicBrandEnv();

  if (!consent) return null;

  const analyticsEnabled =
    analyticsDraft ?? consent.analytics_storage === "granted";
  const adsEnabled = adsDraft ?? consent.ad_storage === "granted";

  const applyChoice = (next: ConsentState) => {
    persistConsentState(next);
    notifyConsentListeners();
    setShowCustomize(false);
    setAnalyticsDraft(null);
    setAdsDraft(null);
    captureBrowserAttribution({
      allowPersistentStorage:
        next.analytics_storage === "granted" || next.ad_storage === "granted",
    });
  };

  if (consent.preference !== "pending" && !showCustomize) {
    return (
      <div className="fixed bottom-4 right-4 z-40">
        <button
          type="button"
          onClick={() => {
            setAnalyticsDraft(consent.analytics_storage === "granted");
            setAdsDraft(consent.ad_storage === "granted");
            setShowCustomize(true);
          }}
          className="inline-flex items-center gap-1.5 rounded-full border border-[#292929] bg-[#181818]/95 px-3 py-1.5 text-xs font-medium text-[#A3A3A3] shadow-lg backdrop-blur transition hover:border-[#A3A3A3] hover:text-white focus-ring-light"
          aria-label="Gerenciar preferências de cookies"
        >
          <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Preferências de cookies</span>
        </button>
      </div>
    );
  }

  return (
    <aside
      role="dialog"
      aria-label="Preferências de cookies e privacidade"
      className="fixed bottom-3 left-3 right-3 z-50 mx-auto max-w-2xl rounded-xl border border-[#292929] bg-[#181818]/98 p-4 text-white shadow-2xl backdrop-blur sm:bottom-5 sm:left-5 sm:right-auto sm:mx-0 sm:max-w-md sm:p-5"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2 text-sm font-semibold text-white">
          <ShieldCheck className="h-4 w-4 text-[#A3A3A3]" aria-hidden="true" />
          <span className="font-heading">Privacidade e Cookies</span>
        </div>
        {consent.preference !== "pending" ? (
          <button
            type="button"
            onClick={() => setShowCustomize(false)}
            className="rounded-md p-1 text-[#A3A3A3] hover:bg-[#292929] hover:text-white focus-ring-light"
            aria-label="Fechar preferências de cookies"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        ) : null}
      </div>

      <p className="mt-2 text-xs leading-relaxed text-[#A3A3A3]">
        Utilizamos cookies essenciais para o funcionamento do formulário e,
        opcionalmente, cookies de medição e mídia para avaliar campanhas. Você
        pode solicitar sua proposta normalmente mesmo recusando cookies
        publicitários. Saiba mais em nossa{" "}
        <Link
          href={privacyPolicyUrl}
          className="text-white underline underline-offset-2 hover:text-[#F5F5F5]"
        >
          Política de Privacidade
        </Link>
        .
      </p>

      {showCustomize ? (
        <div className="mt-3 space-y-2 rounded-lg border border-[#292929] bg-[#111111] p-3 text-xs">
          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium text-white">Essenciais</p>
              <p className="text-[#A3A3A3]">
                Necessários para segurança e envio do formulário.
              </p>
            </div>
            <span className="rounded bg-[#292929] px-2 py-0.5 text-[11px] text-white">
              Sempre ativo
            </span>
          </div>

          <label className="flex cursor-pointer items-center justify-between gap-3 pt-1">
            <div>
              <p className="font-medium text-white">Métricas e Analytics</p>
              <p className="text-[#A3A3A3]">
                Permite medir desempenho de etapas e atribuição de origem.
              </p>
            </div>
            <input
              type="checkbox"
              checked={analyticsEnabled}
              onChange={(e) => setAnalyticsDraft(e.target.checked)}
              className="h-4 w-4 accent-white"
            />
          </label>

          <label className="flex cursor-pointer items-center justify-between gap-3 pt-1">
            <div>
              <p className="font-medium text-white">Cookies publicitários</p>
              <p className="text-[#A3A3A3]">
                Atribuição de conversões para Google Ads e Meta Ads.
              </p>
            </div>
            <input
              type="checkbox"
              checked={adsEnabled}
              onChange={(e) => setAdsDraft(e.target.checked)}
              className="h-4 w-4 accent-white"
            />
          </label>

          <div className="flex flex-wrap justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() =>
                applyChoice(
                  buildConsentState(
                    analyticsEnabled || adsEnabled ? "accepted" : "rejected",
                    { analytics: analyticsEnabled, ads: adsEnabled },
                  ),
                )
              }
              className="rounded-lg bg-white px-3.5 py-2 text-xs font-semibold text-[#111111] transition hover:bg-[#F5F5F5] focus-ring-light"
            >
              Salvar preferências
            </button>
          </div>
        </div>
      ) : (
        <div className="mt-3.5 flex flex-wrap items-center justify-end gap-2">
          <button
            type="button"
            onClick={() => setShowCustomize(true)}
            className="rounded-lg border border-[#292929] px-3 py-1.5 text-xs font-medium text-[#A3A3A3] transition hover:border-[#A3A3A3] hover:text-white focus-ring-light"
          >
            Personalizar
          </button>
          <button
            type="button"
            onClick={() => applyChoice(buildConsentState("rejected"))}
            className="rounded-lg border border-[#292929] bg-[#111111] px-3 py-1.5 text-xs font-medium text-white transition hover:bg-[#292929] focus-ring-light"
          >
            Recusar opcionais
          </button>
          <button
            type="button"
            onClick={() => applyChoice(buildConsentState("accepted"))}
            className="rounded-lg bg-white px-3.5 py-1.5 text-xs font-semibold text-[#111111] transition hover:bg-[#F5F5F5] focus-ring-light"
          >
            Aceitar todos
          </button>
        </div>
      )}
    </aside>
  );
}
