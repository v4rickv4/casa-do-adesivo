"use client";

import { useEffect, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  CheckCircle2,
  ClipboardCheck,
  MessageCircle,
  Sparkles,
} from "lucide-react";
import { brandConfig, getPublicBrandEnv } from "@/config/brand.config";
import { BrandSignature } from "@/components/branding/BrandSignature";
import { AutomotiveBackdrop } from "@/components/branding/AutomotiveBackdrop";
import { CONFIRMATION_RECEIPT_KEY } from "@/components/form/QualificationWizard";
import {
  fireThankYouViewOnce,
  pushDataLayerEvent,
} from "@/lib/tracking/datalayer";
import type { AcquisitionChannel } from "@/types/tracking";

interface ConfirmationReceipt {
  protocol: string;
  clientName: string;
  submissionId: string;
  eventId: string;
  acquisitionChannel?: AcquisitionChannel;
  mode?: "production" | "development_mock";
  warning?: string;
  nextSteps?: string[];
}

const emptySubscribe = () => () => {};

function readReceiptSnapshot(): string | null {
  if (typeof window === "undefined") return null;
  try {
    return window.sessionStorage.getItem(CONFIRMATION_RECEIPT_KEY);
  } catch {
    return null;
  }
}

export function ThankYouView() {
  const router = useRouter();
  const rawReceipt = useSyncExternalStore(
    emptySubscribe,
    readReceiptSnapshot,
    () => null,
  );

  let receipt: ConfirmationReceipt | null = null;
  if (rawReceipt) {
    try {
      receipt = JSON.parse(rawReceipt) as ConfirmationReceipt;
    } catch {
      receipt = null;
    }
  }

  const { whatsappNumber } = getPublicBrandEnv();

  useEffect(() => {
    if (receipt?.submissionId && receipt?.eventId) {
      // Fires thank_you_view only once per submissionId (never re-fires generate_lead)
      fireThankYouViewOnce({
        submissionId: receipt.submissionId,
        eventId: receipt.eventId,
        acquisitionChannel: receipt.acquisitionChannel,
      });
    }
  }, [receipt?.acquisitionChannel, receipt?.eventId, receipt?.submissionId]);

  const handleReturnHome = () => {
    try {
      window.sessionStorage.removeItem(CONFIRMATION_RECEIPT_KEY);
    } catch {
      // ignore
    }
    router.push("/");
  };

  const whatsappHref =
    whatsappNumber && receipt
      ? `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(
          brandConfig.whatsappMessageTemplate.replace(
            "{protocol}",
            receipt.protocol,
          ),
        )}`
      : whatsappNumber
        ? `https://wa.me/${whatsappNumber}`
        : null;

  const handleWhatsAppClick = () => {
    if (!receipt) return;
    pushDataLayerEvent({
      event: "whatsapp_click",
      eventId: `${receipt.eventId}_wa`,
      acquisitionChannel: receipt.acquisitionChannel,
    });
  };

  const steps = receipt?.nextSteps?.length
    ? receipt.nextSteps
    : [...brandConfig.confirmation.nextSteps];

  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-carbon-weave px-4 py-12 text-white">
      <AutomotiveBackdrop />

      <div className="relative z-10 w-full max-w-xl">
        <div className="mb-8 flex justify-center">
          <BrandSignature variant="dark" />
        </div>

        <section
          aria-live="polite"
          className="rounded-2xl border border-[#292929] bg-white p-6 text-[#111111] shadow-2xl sm:p-10"
        >
          <div className="flex flex-col items-center text-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-[#16A34A]/10 text-[#16A34A]">
              <CheckCircle2 className="h-9 w-9 stroke-[2.2]" aria-hidden="true" />
            </div>

            {receipt?.mode === "development_mock" ? (
              <span className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-[#292929]/20 bg-[#F5F5F5] px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-[#292929]">
                <Sparkles className="h-3 w-3" aria-hidden="true" />
                Modo de desenvolvimento (simulado)
              </span>
            ) : null}

            <h1 className="mt-5 font-heading text-2xl font-extrabold text-[#111111] sm:text-3xl">
              {brandConfig.confirmation.title}
            </h1>

            {receipt?.clientName ? (
              <p className="mt-2 text-base font-semibold text-[#292929]">
                {receipt.clientName}
              </p>
            ) : null}

            <p className="mt-3 max-w-md text-sm leading-relaxed text-[#525252]">
              {brandConfig.confirmation.description}
            </p>
          </div>

          {receipt?.protocol ? (
            <div className="mt-6 flex items-center justify-between rounded-xl border border-[#E5E5E5] bg-[#F5F5F5] px-4 py-3.5">
              <div className="flex items-center gap-2.5 text-xs font-semibold uppercase tracking-wider text-[#525252]">
                <ClipboardCheck className="h-4 w-4 text-[#111111]" aria-hidden="true" />
                <span>Protocolo</span>
              </div>
              <span className="font-heading text-sm font-bold tracking-wider text-[#111111]">
                {receipt.protocol}
              </span>
            </div>
          ) : null}

          <div className="mt-6 space-y-3 rounded-xl border border-[#EFEFEF] bg-[#FAFAFA] p-4 sm:p-5">
            <h2 className="font-heading text-xs font-bold uppercase tracking-wider text-[#111111]">
              Próximos passos
            </h2>
            <ol className="space-y-2.5 text-xs leading-relaxed text-[#404040] sm:text-sm">
              {steps.map((step, idx) => (
                <li key={idx} className="flex items-start gap-2.5">
                  <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#111111] text-[11px] font-bold text-white">
                    {idx + 1}
                  </span>
                  <span>{step}</span>
                </li>
              ))}
            </ol>
          </div>

          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            {whatsappHref ? (
              <a
                href={whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                onClick={handleWhatsAppClick}
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#16A34A] px-5 py-3.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#15803D] focus-ring-brand"
              >
                <MessageCircle className="h-4 w-4" aria-hidden="true" />
                <span>{brandConfig.confirmation.whatsappCtaLabel}</span>
              </a>
            ) : null}

            <button
              type="button"
              onClick={handleReturnHome}
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl border border-[#D4D4D4] bg-white px-5 py-3.5 text-sm font-semibold text-[#111111] transition hover:border-[#111111] hover:bg-[#F5F5F5] focus-ring-brand"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              <span>{brandConfig.confirmation.returnHomeLabel}</span>
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}
