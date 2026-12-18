"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Loader2,
  Shield,
  Sparkles,
} from "lucide-react";
import { brandConfig } from "@/config/brand.config";
import { DEFAULT_FORM_VALUES, FORM_STEPS } from "@/config/form.config";
import { BrandSignature } from "@/components/branding/BrandSignature";
import { AutomotiveBackdrop } from "@/components/branding/AutomotiveBackdrop";
import { Step1Contact } from "@/components/form/steps/Step1Contact";
import { Step2Need } from "@/components/form/steps/Step2Need";
import { Step3Investment } from "@/components/form/steps/Step3Investment";
import { Step4Decision } from "@/components/form/steps/Step4Decision";
import { Step5Deadline } from "@/components/form/steps/Step5Deadline";
import { captureBrowserAttribution } from "@/lib/tracking/attribution";
import { readStoredConsent } from "@/lib/tracking/consent";
import {
  fireGenerateLeadOnce,
  pushDataLayerEvent,
} from "@/lib/tracking/datalayer";
import { cn } from "@/lib/utils/cn";
import { validateStepData } from "@/lib/validation/form-schema";
import type {
  LeadSubmissionErrorResponse,
  LeadSubmissionPayload,
  LeadSubmissionResponse,
  QualificationFormValues,
} from "@/types/form";

function generateId(prefix: string): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `${prefix}_${crypto.randomUUID().replace(/-/g, "")}`;
  }
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
}

export const CONFIRMATION_RECEIPT_KEY = "cda_confirmation_receipt_v1";

export function QualificationWizard() {
  const router = useRouter();
  const [currentStepIndex, setCurrentStepIndex] = useState(0);
  const [maxCompletedStep, setMaxCompletedStep] = useState(-1);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [turnstileToken, setTurnstileToken] = useState<string | undefined>(
    undefined,
  );

  const submissionIdRef = useRef<string>("");
  const eventIdRef = useRef<string>("");
  const recoveryTokenRef = useRef<string | undefined>(undefined);
  const formStartedRef = useRef(false);
  const formViewFiredRef = useRef(false);
  const stepPanelRef = useRef<HTMLDivElement | null>(null);

  const form = useForm<QualificationFormValues>({
    defaultValues: DEFAULT_FORM_VALUES,
    mode: "onSubmit",
    reValidateMode: "onChange",
  });

  const currentStep = FORM_STEPS[currentStepIndex];
  const totalSteps = FORM_STEPS.length;
  const progressPercent = Math.round(((currentStepIndex + 1) / totalSteps) * 100);

  const ensureIds = useCallback(() => {
    if (!submissionIdRef.current) {
      submissionIdRef.current = generateId("sub");
    }
    if (!eventIdRef.current) {
      eventIdRef.current = generateId("evt");
    }
    return {
      submissionId: submissionIdRef.current,
      eventId: eventIdRef.current,
    };
  }, []);

  useEffect(() => {
    const { eventId } = ensureIds();
    if (!formViewFiredRef.current) {
      formViewFiredRef.current = true;
      pushDataLayerEvent({
        event: "form_view",
        eventId,
        stepNumber: 1,
        stepName: FORM_STEPS[0].title,
      });
      pushDataLayerEvent({
        event: "form_step_view",
        eventId,
        stepNumber: 1,
        stepName: FORM_STEPS[0].title,
      });
    }
  }, [ensureIds]);

  const handleFirstInteraction = useCallback(() => {
    if (formStartedRef.current) return;
    formStartedRef.current = true;
    const { eventId } = ensureIds();
    pushDataLayerEvent({
      event: "form_start",
      eventId,
      stepNumber: currentStep.number,
      stepName: currentStep.title,
    });
  }, [currentStep.number, currentStep.title, ensureIds]);

  const focusStepContainer = useCallback(() => {
    window.requestAnimationFrame(() => {
      stepPanelRef.current?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    });
  }, []);

  const scrollToFirstErrorField = useCallback(
    (stepId: (typeof FORM_STEPS)[number]["id"], fieldErrors: Record<string, string>) => {
      const visualOrderByStep: Record<
        (typeof FORM_STEPS)[number]["id"],
        string[]
      > = {
        contact: [
          "fullName",
          "company",
          "role",
          "whatsapp",
          "email",
          "segment",
          "segmentOther",
          "howDidYouHear",
          "howDidYouHearOther",
        ],
        need: [
          "services",
          "servicesOther",
          "projectObjective",
          "projectObjectiveOther",
          "surfaceTypes",
          "surfaceTypesOther",
          "quantity",
          "artworkStatus",
          "projectDescription",
          "importance",
        ],
        investment: ["hasBudgetDefined", "investmentRange", "paymentMethod"],
        decision: [
          "decisionRole",
          "otherApprovers",
          "otherApproversOther",
          "approverContact",
          "formalHiringProcess",
        ],
        deadline: [
          "desiredDeadline",
          "deadlineDate",
          "deadlineReason",
          "deadlineReasonOther",
          "vehicleAvailability",
          "contactAuthorization",
        ],
      };

      const ordered = visualOrderByStep[stepId] ?? [];
      const firstErrorField =
        ordered.find((key) => Boolean(fieldErrors[key])) ??
        Object.keys(fieldErrors)[0];

      if (!firstErrorField) return;

      window.requestAnimationFrame(() => {
        const target =
          document.getElementById(firstErrorField) ??
          document.querySelector<HTMLElement>(
            `[data-field="${firstErrorField}"]`,
          );

        if (!target) return;

        target.scrollIntoView({
          behavior: "smooth",
          block: "center",
        });

        const focusable =
          target.matches("input, textarea, select, button")
            ? target
            : target.querySelector<HTMLElement>(
                "input, textarea, select, button",
              ) ?? target;

        try {
          focusable.focus({ preventScroll: true });
        } catch {
          focusable.focus();
        }
      });
    },
    [],
  );

  const validateAndAdvance = async () => {
    setSubmitError(null);
    const values = form.getValues();
    const validation = validateStepData(currentStep.id, values);
    const { eventId } = ensureIds();

    if (!validation.success) {
      const errorEntries = Object.entries(validation.fieldErrors);
      for (const [field, message] of errorEntries) {
        form.setError(field as keyof QualificationFormValues, {
          type: "manual",
          message,
        });
      }

      pushDataLayerEvent({
        event: "form_validation_error",
        eventId,
        stepNumber: currentStep.number,
        stepName: currentStep.title,
        errorCount: errorEntries.length,
      });

      scrollToFirstErrorField(currentStep.id, validation.fieldErrors);
      return;
    }

    pushDataLayerEvent({
      event: "form_step_complete",
      eventId,
      stepNumber: currentStep.number,
      stepName: currentStep.title,
    });

    const nextIndex = Math.min(totalSteps - 1, currentStepIndex + 1);
    setMaxCompletedStep((prev) => Math.max(prev, currentStepIndex));
    setCurrentStepIndex(nextIndex);

    pushDataLayerEvent({
      event: "form_step_view",
      eventId,
      stepNumber: FORM_STEPS[nextIndex].number,
      stepName: FORM_STEPS[nextIndex].title,
    });

    focusStepContainer();
  };

  const handleGoBack = () => {
    if (currentStepIndex === 0 || isSubmitting) return;
    setSubmitError(null);
    const prevIndex = currentStepIndex - 1;
    setCurrentStepIndex(prevIndex);

    const { eventId } = ensureIds();
    pushDataLayerEvent({
      event: "form_step_view",
      eventId,
      stepNumber: FORM_STEPS[prevIndex].number,
      stepName: FORM_STEPS[prevIndex].title,
    });

    focusStepContainer();
  };

  const handleStepShortcut = (targetIndex: number) => {
    if (isSubmitting) return;
    if (targetIndex <= maxCompletedStep + 1 && targetIndex <= currentStepIndex) {
      setSubmitError(null);
      setCurrentStepIndex(targetIndex);
      const { eventId } = ensureIds();
      pushDataLayerEvent({
        event: "form_step_view",
        eventId,
        stepNumber: FORM_STEPS[targetIndex].number,
        stepName: FORM_STEPS[targetIndex].title,
      });
    }
  };

  const handleFinalSubmit = async () => {
    if (isSubmitting) return;
    setSubmitError(null);

    const values = form.getValues();
    const validation = validateStepData("deadline", values);
    const { submissionId, eventId } = ensureIds();

    if (!validation.success) {
      const errorEntries = Object.entries(validation.fieldErrors);
      for (const [field, message] of errorEntries) {
        form.setError(field as keyof QualificationFormValues, {
          type: "manual",
          message,
        });
      }
      pushDataLayerEvent({
        event: "form_validation_error",
        eventId,
        stepNumber: currentStep.number,
        stepName: currentStep.title,
        errorCount: errorEntries.length,
      });
      scrollToFirstErrorField(currentStep.id, validation.fieldErrors);
      return;
    }

    setIsSubmitting(true);

    const consent = readStoredConsent();
    const allowPersistentStorage =
      consent.analytics_storage === "granted" ||
      consent.ad_storage === "granted";
    const trackingSnapshot = captureBrowserAttribution({
      allowPersistentStorage,
    });

    pushDataLayerEvent({
      event: "form_submit_attempt",
      eventId,
      stepNumber: currentStep.number,
      stepName: currentStep.title,
      acquisitionChannel: trackingSnapshot.effectiveChannel,
    });

    const nowIso = new Date().toISOString();
    const payload: LeadSubmissionPayload = {
      form: values,
      tracking: trackingSnapshot,
      meta: {
        submissionId,
        eventId,
        submittedAt: nowIso,
        authorizationAt: nowIso,
        authorizationTermVersion: brandConfig.authorizationTermVersion,
        formVersion: brandConfig.formVersion,
        ...(turnstileToken ? { turnstileToken } : {}),
        ...(recoveryTokenRef.current
          ? { recoveryToken: recoveryTokenRef.current }
          : {}),
      },
    };

    try {
      const response = await fetch("/api/leads", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      const data = (await response.json()) as
        | LeadSubmissionResponse
        | LeadSubmissionErrorResponse;

      if (!response.ok || !data.success) {
        const errData = data as LeadSubmissionErrorResponse;
        if (errData.recoveryToken) {
          recoveryTokenRef.current = errData.recoveryToken;
        }
        pushDataLayerEvent({
          event: "form_submit_error",
          eventId,
          stepNumber: currentStep.number,
          stepName: currentStep.title,
        });
        setSubmitError(
          errData.message ||
            "Não foi possível enviar sua solicitação. Tente novamente.",
        );
        setIsSubmitting(false);
        return;
      }

      // Trigger generate_lead ONLY after confirmed Kommo lead creation AND qualification note registration
      fireGenerateLeadOnce({
        submissionId: data.submissionId,
        eventId: data.eventId,
        acquisitionChannel: trackingSnapshot.effectiveChannel,
      });

      try {
        window.sessionStorage.setItem(
          CONFIRMATION_RECEIPT_KEY,
          JSON.stringify({
            protocol: data.protocol,
            clientName: data.clientName,
            submissionId: data.submissionId,
            eventId: data.eventId,
            acquisitionChannel: trackingSnapshot.effectiveChannel,
            mode: data.mode,
            warning: data.warning,
            nextSteps: data.nextSteps,
          }),
        );
      } catch {
        // continue navigation even if sessionStorage is restricted
      }

      // Reset wizard state cleanly so returning to "/" starts a fresh submission
      form.reset(DEFAULT_FORM_VALUES);
      submissionIdRef.current = "";
      eventIdRef.current = "";
      recoveryTokenRef.current = undefined;
      formStartedRef.current = false;
      setCurrentStepIndex(0);
      setMaxCompletedStep(-1);
      setIsSubmitting(false);

      router.push("/obrigado");
    } catch {
      pushDataLayerEvent({
        event: "form_submit_error",
        eventId,
        stepNumber: currentStep.number,
        stepName: currentStep.title,
      });
      setSubmitError(
        "Falha de conexão ao enviar sua solicitação. Suas respostas continuam salvas; tente novamente.",
      );
      setIsSubmitting(false);
    }
  };

  const renderCurrentStep = () => {
    switch (currentStep.id) {
      case "contact":
        return (
          <Step1Contact form={form} onInteraction={handleFirstInteraction} />
        );
      case "need":
        return <Step2Need form={form} />;
      case "investment":
        return <Step3Investment form={form} />;
      case "decision":
        return <Step4Decision form={form} />;
      case "deadline":
        return (
          <Step5Deadline
            form={form}
            onTurnstileTokenChange={setTurnstileToken}
          />
        );
    }
  };

  return (
    <div className="min-h-screen w-full bg-[#111111] lg:grid lg:grid-cols-12">
      {/* LEFT INSTITUTIONAL AREA (Fixed sticky column on desktop, top header on mobile) */}
      <aside className="relative flex flex-col justify-between overflow-hidden bg-carbon-weave px-6 py-8 text-white lg:sticky lg:top-0 lg:col-span-5 lg:h-screen lg:overflow-y-auto lg:px-10 lg:py-10 xl:px-14">
        <AutomotiveBackdrop />

        <div className="relative z-10 space-y-6">
          <BrandSignature variant="dark" />

          <div className="space-y-4">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#292929] bg-[#181818]/90 px-3.5 py-1.5 text-[11px] font-medium tracking-wide text-[#F5F5F5]">
              <Sparkles className="h-3.5 w-3.5 text-[#A3A3A3]" aria-hidden="true" />
              <span>{brandConfig.hero.highlightsLine}</span>
            </div>

            <h1 className="font-heading text-2xl font-extrabold leading-tight tracking-tight text-white sm:text-3xl xl:text-[2.35rem]">
              {brandConfig.hero.headline}
            </h1>

            <p className="max-w-lg text-sm leading-relaxed text-[#A3A3A3] sm:text-base">
              {brandConfig.hero.description}
            </p>
          </div>

          {/* Desktop 5-step vertical tracker */}
          <nav
            aria-label="Etapas do formulário"
            className="hidden space-y-2.5 pt-2 lg:block"
          >
            {FORM_STEPS.map((step, index) => {
              const isCurrent = index === currentStepIndex;
              const isDone = index < currentStepIndex || index <= maxCompletedStep;
              const canJump = index < currentStepIndex;

              return (
                <button
                  key={step.id}
                  type="button"
                  disabled={!canJump}
                  onClick={() => handleStepShortcut(index)}
                  className={cn(
                    "flex w-full items-center gap-3.5 rounded-xl border px-4 py-3 text-left transition-all focus-ring-light",
                    isCurrent
                      ? "border-white/30 bg-[#181818] text-white shadow-lg"
                      : isDone
                        ? "border-[#292929] bg-[#141414]/80 text-[#F5F5F5] hover:border-[#A3A3A3]/40"
                        : "cursor-default border-transparent bg-transparent text-[#737373]",
                  )}
                >
                  <span
                    className={cn(
                      "flex h-7 w-7 shrink-0 items-center justify-center rounded-full border text-xs font-bold transition-colors",
                      isCurrent
                        ? "border-white bg-white text-[#111111]"
                        : isDone
                          ? "border-[#16A34A] bg-[#16A34A] text-white"
                          : "border-[#292929] bg-[#181818] text-[#A3A3A3]",
                    )}
                  >
                    {isDone && !isCurrent ? (
                      <Check className="h-3.5 w-3.5 stroke-[2.75]" aria-hidden="true" />
                    ) : (
                      step.number
                    )}
                  </span>

                  <div className="min-w-0 flex-1">
                    <p className="font-heading text-xs font-bold uppercase tracking-wider">
                      Etapa 0{step.number} — {step.title}
                    </p>
                    <p
                      className={cn(
                        "truncate text-xs",
                        isCurrent ? "text-[#A3A3A3]" : "text-[#737373]",
                      )}
                    >
                      {step.subtitle}
                    </p>
                  </div>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Institutional trust footer on desktop */}
        <div className="relative z-10 mt-8 hidden border-t border-[#292929] pt-6 lg:block">
          <div className="flex items-center gap-2.5 text-xs text-[#A3A3A3]">
            <Shield className="h-4 w-4 shrink-0 text-white" aria-hidden="true" />
            <span>
              Atendimento consultivo para envelopamento automotivo, frotas e
              comunicação visual corporativa.
            </span>
          </div>
        </div>
      </aside>

      {/* RIGHT FORM AREA */}
      <main
        ref={stepPanelRef}
        className="flex flex-1 flex-col justify-between bg-[#F5F5F5] px-4 pt-6 pb-16 sm:px-8 sm:pt-10 lg:col-span-7 lg:min-h-screen lg:px-12 lg:pt-12"
      >
        <div className="mx-auto w-full max-w-2xl">
          {/* Progress header */}
          <div className="mb-6 space-y-3">
            <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-[#525252]">
              <span>
                Etapa {currentStep.number} de {totalSteps}
              </span>
              <span>{progressPercent}% concluído</span>
            </div>

            {/* Linear progress bar */}
            <div
              role="progressbar"
              aria-valuenow={progressPercent}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label="Progresso do formulário"
              className="h-2 w-full overflow-hidden rounded-full bg-[#E0E0E0]"
            >
              <div
                className="h-full rounded-full bg-[#111111] transition-all duration-300 ease-out"
                style={{ width: `${progressPercent}%` }}
              />
            </div>

            {/* Mobile compact step indicators */}
            <div className="flex items-center gap-1.5 lg:hidden">
              {FORM_STEPS.map((step, index) => (
                <div
                  key={step.id}
                  className={cn(
                    "h-1.5 flex-1 rounded-full transition-colors",
                    index < currentStepIndex
                      ? "bg-[#16A34A]"
                      : index === currentStepIndex
                        ? "bg-[#111111]"
                        : "bg-[#D4D4D4]",
                  )}
                />
              ))}
            </div>
          </div>

          {/* Main Form Card */}
          <form
            noValidate
            onSubmit={(e) => {
              e.preventDefault();
              if (currentStepIndex < totalSteps - 1) {
                void validateAndAdvance();
              } else {
                void handleFinalSubmit();
              }
            }}
            className="rounded-2xl border border-[#E5E5E5] bg-white p-5 shadow-sm sm:p-8"
          >
            <div className="mb-6 border-b border-[#F0F0F0] pb-5">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.14em] text-[#737373]">
                <span className="inline-flex h-5 w-5 items-center justify-center rounded bg-[#111111] text-[11px] font-bold text-white">
                  {currentStep.number}
                </span>
                <span>{currentStep.title}</span>
              </div>
              <h2 className="mt-2 font-heading text-xl font-bold text-[#111111] sm:text-2xl">
                {currentStep.title}
              </h2>
              <p className="mt-1 text-sm text-[#525252]">
                {currentStep.subtitle}
              </p>
            </div>

            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={currentStep.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.18, ease: "easeOut" }}
              >
                {renderCurrentStep()}
              </motion.div>
            </AnimatePresence>

            {submitError ? (
              <div
                role="alert"
                className="mt-6 flex items-start gap-3 rounded-xl border border-[#DC2626]/30 bg-[#DC2626]/5 p-4 text-sm text-[#DC2626]"
              >
                <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
                <div>
                  <p className="font-semibold">Não foi possível concluir</p>
                  <p className="mt-0.5 text-xs leading-relaxed text-[#991B1B]">
                    {submitError}
                  </p>
                </div>
              </div>
            ) : null}

            {/* Navigation Footer */}
            <div className="mt-8 flex flex-col-reverse gap-3 border-t border-[#F0F0F0] pt-6 sm:flex-row sm:items-center sm:justify-between">
              {currentStepIndex > 0 ? (
                <button
                  type="button"
                  onClick={handleGoBack}
                  disabled={isSubmitting}
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#D4D4D4] bg-white px-5 py-3 text-sm font-semibold text-[#111111] transition hover:border-[#111111] hover:bg-[#FAFAFA] disabled:opacity-50 focus-ring-brand"
                >
                  <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                  <span>Voltar</span>
                </button>
              ) : (
                <div className="hidden sm:block" />
              )}

              {currentStepIndex < totalSteps - 1 ? (
                <button
                  type="submit"
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#111111] px-6 py-3.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#292929] focus-ring-brand"
                >
                  <span>Continuar</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
              ) : (
                <button
                  type="submit"
                  disabled={isSubmitting}
                  aria-busy={isSubmitting}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#111111] px-7 py-3.5 text-sm font-semibold text-white shadow-md transition hover:bg-[#292929] disabled:cursor-not-allowed disabled:opacity-70 focus-ring-brand"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                      <span>Enviando solicitação...</span>
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                      <span>{brandConfig.submitButtonLabel}</span>
                    </>
                  )}
                </button>
              )}
            </div>
          </form>
        </div>

        <footer className="mx-auto mt-8 w-full max-w-2xl text-center text-xs text-[#737373]">
          {brandConfig.displayName} • Seus dados são usados apenas para elaborar
          sua proposta.
        </footer>
      </main>
    </div>
  );
}
