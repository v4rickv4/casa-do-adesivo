"use client";

import type { UseFormReturn } from "react-hook-form";
import {
  HOW_DID_YOU_HEAR_OPTIONS,
  SEGMENT_OPTIONS,
} from "@/config/form.config";
import { FieldWrapper } from "@/components/ui/FieldWrapper";
import { OptionCard } from "@/components/ui/OptionCard";
import { TextInput } from "@/components/ui/TextInput";
import { formatBrazilianPhone } from "@/lib/utils/phone";
import type { QualificationFormValues } from "@/types/form";

interface StepProps {
  form: UseFormReturn<QualificationFormValues>;
  onInteraction: () => void;
}

export function Step1Contact({ form, onInteraction }: StepProps) {
  const {
    register,
    watch,
    setValue,
    clearErrors,
    formState: { errors },
  } = form;

  const fullName = watch("fullName");
  const company = watch("company");
  const role = watch("role");
  const whatsapp = watch("whatsapp");
  const email = watch("email");
  const segment = watch("segment");
  const howDidYouHear = watch("howDidYouHear");

  return (
    <div className="space-y-6" onFocusCapture={onInteraction}>
      <div className="grid gap-5 sm:grid-cols-2">
        <FieldWrapper
          id="fullName"
          label="Nome completo"
          required
          error={errors.fullName?.message}
          className="sm:col-span-2"
        >
          <TextInput
            id="fullName"
            type="text"
            autoComplete="name"
            placeholder="Ex.: João Silva"
            hasError={Boolean(errors.fullName)}
            isFilled={Boolean(fullName?.trim())}
            aria-invalid={Boolean(errors.fullName)}
            {...register("fullName", {
              onChange: () => clearErrors("fullName"),
            })}
          />
        </FieldWrapper>

        <FieldWrapper
          id="company"
          label="Empresa"
          hint="Deixe em branco caso seja pessoa física."
          error={errors.company?.message}
        >
          <TextInput
            id="company"
            type="text"
            autoComplete="organization"
            placeholder="Nome da sua empresa"
            hasError={Boolean(errors.company)}
            isFilled={Boolean(company?.trim())}
            {...register("company")}
          />
        </FieldWrapper>

        <FieldWrapper
          id="role"
          label="Cargo / Função"
          error={errors.role?.message}
        >
          <TextInput
            id="role"
            type="text"
            autoComplete="organization-title"
            placeholder="Ex.: Diretor, Compras, Marketing"
            hasError={Boolean(errors.role)}
            isFilled={Boolean(role?.trim())}
            {...register("role")}
          />
        </FieldWrapper>

        <FieldWrapper
          id="whatsapp"
          label="WhatsApp com DDD"
          required
          error={errors.whatsapp?.message}
        >
          <TextInput
            id="whatsapp"
            type="tel"
            inputMode="tel"
            autoComplete="tel-national"
            placeholder="(11) 99999-9999"
            hasError={Boolean(errors.whatsapp)}
            isFilled={Boolean(whatsapp?.trim())}
            aria-invalid={Boolean(errors.whatsapp)}
            value={whatsapp}
            onChange={(e) => {
              const masked = formatBrazilianPhone(e.target.value);
              setValue("whatsapp", masked, { shouldDirty: true });
              clearErrors("whatsapp");
            }}
          />
        </FieldWrapper>

        <FieldWrapper
          id="email"
          label="E-mail"
          error={errors.email?.message}
        >
          <TextInput
            id="email"
            type="email"
            inputMode="email"
            autoComplete="email"
            placeholder="voce@empresa.com.br"
            hasError={Boolean(errors.email)}
            isFilled={Boolean(email?.trim())}
            aria-invalid={Boolean(errors.email)}
            {...register("email", {
              onChange: () => clearErrors("email"),
            })}
          />
        </FieldWrapper>
      </div>

      <FieldWrapper
        id="segment"
        label="Segmento da empresa"
        required
        asFieldset
        error={errors.segment?.message}
      >
        <div
          role="radiogroup"
          aria-label="Segmento da empresa"
          className="grid gap-2.5 sm:grid-cols-2"
        >
          {SEGMENT_OPTIONS.map((option) => (
            <OptionCard
              key={option}
              label={option}
              mode="single"
              compact
              selected={segment === option}
              onSelect={() => {
                setValue("segment", option, { shouldDirty: true });
                clearErrors("segment");
                if (option !== "Outros") {
                  setValue("segmentOther", "");
                  clearErrors("segmentOther");
                }
              }}
            />
          ))}
        </div>

        {segment === "Outros" ? (
          <div className="pt-2">
            <FieldWrapper
              id="segmentOther"
              label="Qual é o segmento?"
              required
              error={errors.segmentOther?.message}
            >
              <TextInput
                id="segmentOther"
                type="text"
                placeholder="Descreva o segmento da sua empresa"
                hasError={Boolean(errors.segmentOther)}
                aria-invalid={Boolean(errors.segmentOther)}
                {...register("segmentOther", {
                  onChange: () => clearErrors("segmentOther"),
                })}
              />
            </FieldWrapper>
          </div>
        ) : null}
      </FieldWrapper>

      <FieldWrapper
        id="howDidYouHear"
        label="Como conheceu a Em Foco?"
        asFieldset
        error={errors.howDidYouHear?.message}
      >
        <div
          role="radiogroup"
          aria-label="Como conheceu a Em Foco?"
          className="grid gap-2.5 sm:grid-cols-2"
        >
          {HOW_DID_YOU_HEAR_OPTIONS.map((option) => (
            <OptionCard
              key={option}
              label={option}
              mode="single"
              compact
              selected={howDidYouHear === option}
              onSelect={() => {
                const next = howDidYouHear === option ? "" : option;
                setValue("howDidYouHear", next, { shouldDirty: true });
                clearErrors("howDidYouHear");
                if (next !== "Outro") {
                  setValue("howDidYouHearOther", "");
                  clearErrors("howDidYouHearOther");
                }
              }}
            />
          ))}
        </div>

        {howDidYouHear === "Outro" ? (
          <div className="pt-2">
            <FieldWrapper
              id="howDidYouHearOther"
              label="Por onde nos conheceu?"
              required
              error={errors.howDidYouHearOther?.message}
            >
              <TextInput
                id="howDidYouHearOther"
                type="text"
                placeholder="Conte como encontrou a Casa do Adesivo / Em Foco"
                hasError={Boolean(errors.howDidYouHearOther)}
                aria-invalid={Boolean(errors.howDidYouHearOther)}
                {...register("howDidYouHearOther", {
                  onChange: () => clearErrors("howDidYouHearOther"),
                })}
              />
            </FieldWrapper>
          </div>
        ) : null}
      </FieldWrapper>
    </div>
  );
}
