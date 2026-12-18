"use client";

import Link from "next/link";
import type { UseFormReturn } from "react-hook-form";
import { AlertCircle, Check, Info } from "lucide-react";
import { brandConfig, getPublicBrandEnv } from "@/config/brand.config";
import {
  DEADLINE_REASON_OPTIONS,
  DESIRED_DEADLINE_OPTIONS,
  VEHICLE_AVAILABILITY_OPTIONS,
  projectInvolvesVehicle,
} from "@/config/form.config";
import { FieldWrapper } from "@/components/ui/FieldWrapper";
import { OptionCard } from "@/components/ui/OptionCard";
import { TextInput } from "@/components/ui/TextInput";
import { TurnstileWidget } from "@/components/privacy/TurnstileWidget";
import { cn } from "@/lib/utils/cn";
import type { QualificationFormValues } from "@/types/form";

interface StepProps {
  form: UseFormReturn<QualificationFormValues>;
  onTurnstileTokenChange: (token: string | undefined) => void;
}

function getTodayIsoDate(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function Step5Deadline({ form, onTurnstileTokenChange }: StepProps) {
  const {
    register,
    watch,
    setValue,
    clearErrors,
    formState: { errors },
  } = form;

  const desiredDeadline = watch("desiredDeadline");
  const deadlineDate = watch("deadlineDate");
  const deadlineReason = watch("deadlineReason");
  const surfaceTypes = watch("surfaceTypes");
  const vehicleAvailability = watch("vehicleAvailability");
  const contactAuthorization = watch("contactAuthorization");

  const hasVehicle = projectInvolvesVehicle(surfaceTypes);
  const { privacyPolicyUrl } = getPublicBrandEnv();
  const todayIso = getTodayIsoDate();

  return (
    <div className="space-y-6">
      <FieldWrapper
        id="desiredDeadline"
        label="Para quando você precisa do serviço pronto?"
        required
        asFieldset
        error={errors.desiredDeadline?.message}
      >
        <div
          role="radiogroup"
          aria-label="Para quando você precisa do serviço pronto?"
          className="grid gap-2.5 sm:grid-cols-2"
        >
          {DESIRED_DEADLINE_OPTIONS.map((option) => (
            <OptionCard
              key={option}
              label={option}
              mode="single"
              compact
              selected={desiredDeadline === option}
              onSelect={() => {
                setValue("desiredDeadline", option, { shouldDirty: true });
                clearErrors("desiredDeadline");
              }}
            />
          ))}
        </div>
      </FieldWrapper>

      <FieldWrapper
        id="deadlineDate"
        label="Existe uma data limite? Se sim, qual?"
        error={errors.deadlineDate?.message}
      >
        <TextInput
          id="deadlineDate"
          type="date"
          min={todayIso}
          hasError={Boolean(errors.deadlineDate)}
          isFilled={Boolean(deadlineDate)}
          aria-invalid={Boolean(errors.deadlineDate)}
          {...register("deadlineDate", {
            onChange: () => clearErrors("deadlineDate"),
          })}
        />
      </FieldWrapper>

      <FieldWrapper
        id="deadlineReason"
        label="O que está motivando esse prazo?"
        asFieldset
        error={errors.deadlineReason?.message}
      >
        <div
          role="radiogroup"
          aria-label="O que está motivando esse prazo?"
          className="grid gap-2.5 sm:grid-cols-2"
        >
          {DEADLINE_REASON_OPTIONS.map((option) => (
            <OptionCard
              key={option}
              label={option}
              mode="single"
              compact
              selected={deadlineReason === option}
              onSelect={() => {
                const next = deadlineReason === option ? "" : option;
                setValue("deadlineReason", next, { shouldDirty: true });
                clearErrors("deadlineReason");
                if (next !== "Outro") {
                  setValue("deadlineReasonOther", "");
                  clearErrors("deadlineReasonOther");
                }
              }}
            />
          ))}
        </div>

        {deadlineReason === "Outro" ? (
          <div className="pt-2">
            <FieldWrapper
              id="deadlineReasonOther"
              label="Qual o motivo do prazo?"
              required
              error={errors.deadlineReasonOther?.message}
            >
              <TextInput
                id="deadlineReasonOther"
                type="text"
                placeholder="Informe o motivo específico"
                hasError={Boolean(errors.deadlineReasonOther)}
                aria-invalid={Boolean(errors.deadlineReasonOther)}
                {...register("deadlineReasonOther", {
                  onChange: () => clearErrors("deadlineReasonOther"),
                })}
              />
            </FieldWrapper>
          </div>
        ) : null}
      </FieldWrapper>

      {hasVehicle ? (
        <FieldWrapper
          id="vehicleAvailability"
          label="Disponibilidade para deixar o(s) veículo(s) na Em Foco"
          required
          asFieldset
          error={errors.vehicleAvailability?.message}
        >
          <div
            role="radiogroup"
            aria-label="Disponibilidade para deixar o(s) veículo(s) na Em Foco"
            className="space-y-2.5"
          >
            {VEHICLE_AVAILABILITY_OPTIONS.map((option) => (
              <OptionCard
                key={option}
                label={option}
                mode="single"
                selected={vehicleAvailability === option}
                onSelect={() => {
                  setValue("vehicleAvailability", option, {
                    shouldDirty: true,
                  });
                  clearErrors("vehicleAvailability");
                }}
              />
            ))}
          </div>
        </FieldWrapper>
      ) : (
        <div className="flex items-start gap-2.5 rounded-xl border border-[#E5E5E5] bg-[#FAFAFA] p-3.5 text-xs text-[#525252]">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#292929]" aria-hidden="true" />
          <p>
            Como o projeto selecionado não envolve veículos, a disponibilidade
            de veículo será registrada automaticamente como{" "}
            <strong className="font-semibold text-[#111111]">
              Não se aplica
            </strong>
            .
          </p>
        </div>
      )}

      {/* Honeypot anti-bot field (hidden from human users and screen readers) */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed -left-[9999px] top-0 h-0 w-0 overflow-hidden opacity-0"
      >
        <label htmlFor="websiteUrl">Website</label>
        <input
          id="websiteUrl"
          type="text"
          tabIndex={-1}
          autoComplete="off"
          {...register("websiteUrl")}
        />
      </div>

      {/* Commercial contact authorization (separate from cookie preferences) */}
      <div className="rounded-xl border border-[#D4D4D4] bg-[#FAFAFA] p-4">
        <div className="flex items-start gap-3">
          <button
            id="contactAuthorization"
            type="button"
            role="checkbox"
            aria-checked={contactAuthorization}
            aria-invalid={Boolean(errors.contactAuthorization)}
            onClick={() => {
              setValue("contactAuthorization", !contactAuthorization, {
                shouldDirty: true,
              });
              clearErrors("contactAuthorization");
            }}
            className={cn(
              "mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-colors focus-ring-brand",
              contactAuthorization
                ? "border-[#111111] bg-[#111111] text-white"
                : errors.contactAuthorization
                  ? "border-[#DC2626] bg-white"
                  : "border-[#737373] bg-white hover:border-[#111111]",
            )}
          >
            {contactAuthorization ? (
              <Check className="h-3.5 w-3.5 stroke-[2.75]" aria-hidden="true" />
            ) : null}
          </button>

          <div className="space-y-1.5 text-xs leading-relaxed text-[#292929]">
            <label
              htmlFor="contactAuthorization"
              className="cursor-pointer font-medium text-[#111111]"
            >
              {brandConfig.authorizationText}{" "}
              <span className="text-[#DC2626]" aria-hidden="true">
                *
              </span>
            </label>
            <p className="text-[#525252]">
              Ao enviar, você concorda com o tratamento dos dados exclusivamente
              para este atendimento, conforme nossa{" "}
              <Link
                href={privacyPolicyUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="font-medium text-[#111111] underline underline-offset-2 hover:text-[#292929]"
              >
                Política de Privacidade
              </Link>
              .
            </p>
          </div>
        </div>

        {errors.contactAuthorization?.message ? (
          <p
            role="alert"
            className="mt-2.5 flex items-center gap-1.5 text-xs font-medium text-[#DC2626]"
          >
            <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{errors.contactAuthorization.message}</span>
          </p>
        ) : null}
      </div>

      <TurnstileWidget onTokenChange={onTurnstileTokenChange} />
    </div>
  );
}
