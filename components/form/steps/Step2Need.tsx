"use client";

import type { UseFormReturn } from "react-hook-form";
import {
  ARTWORK_STATUS_OPTIONS,
  IMPORTANCE_SCALE,
  PROJECT_OBJECTIVE_OPTIONS,
  QUANTITY_OPTIONS,
  SERVICE_OPTIONS,
  SURFACE_TYPE_OPTIONS,
} from "@/config/form.config";
import { FieldWrapper } from "@/components/ui/FieldWrapper";
import { OptionCard } from "@/components/ui/OptionCard";
import { TextAreaInput, TextInput } from "@/components/ui/TextInput";
import { cn } from "@/lib/utils/cn";
import type { QualificationFormValues } from "@/types/form";

interface StepProps {
  form: UseFormReturn<QualificationFormValues>;
}

export function Step2Need({ form }: StepProps) {
  const {
    register,
    watch,
    setValue,
    clearErrors,
    formState: { errors },
  } = form;

  const services = watch("services");
  const projectObjective = watch("projectObjective");
  const surfaceTypes = watch("surfaceTypes");
  const quantity = watch("quantity");
  const artworkStatus = watch("artworkStatus");
  const projectDescription = watch("projectDescription");
  const importance = watch("importance");

  const toggleMulti = (
    field: "services" | "surfaceTypes",
    current: string[],
    option: string,
    otherField: "servicesOther" | "surfaceTypesOther",
  ) => {
    const exists = current.includes(option);
    const next = exists
      ? current.filter((item) => item !== option)
      : [...current, option];
    setValue(field, next, { shouldDirty: true });
    clearErrors(field);
    if (!next.includes("Outro")) {
      setValue(otherField, "");
      clearErrors(otherField);
    }
  };

  return (
    <div className="space-y-6">
      <FieldWrapper
        id="services"
        label="Qual serviço você procura?"
        required
        asFieldset
        hint="Você pode selecionar uma ou mais opções."
        error={errors.services?.message}
      >
        <div className="grid gap-2.5 sm:grid-cols-2">
          {SERVICE_OPTIONS.map((option) => (
            <OptionCard
              key={option}
              label={option}
              mode="multiple"
              compact
              selected={services.includes(option)}
              onSelect={() =>
                toggleMulti("services", services, option, "servicesOther")
              }
            />
          ))}
        </div>

        {services.includes("Outro") ? (
          <div className="pt-2">
            <FieldWrapper
              id="servicesOther"
              label="Qual outro serviço você procura?"
              required
              error={errors.servicesOther?.message}
            >
              <TextInput
                id="servicesOther"
                type="text"
                placeholder="Descreva o serviço desejado"
                hasError={Boolean(errors.servicesOther)}
                aria-invalid={Boolean(errors.servicesOther)}
                {...register("servicesOther", {
                  onChange: () => clearErrors("servicesOther"),
                })}
              />
            </FieldWrapper>
          </div>
        ) : null}
      </FieldWrapper>

      <FieldWrapper
        id="projectObjective"
        label="Qual o principal objetivo do projeto?"
        required
        asFieldset
        error={errors.projectObjective?.message}
      >
        <div
          role="radiogroup"
          aria-label="Qual o principal objetivo do projeto?"
          className="grid gap-2.5 sm:grid-cols-2"
        >
          {PROJECT_OBJECTIVE_OPTIONS.map((option) => (
            <OptionCard
              key={option}
              label={option}
              mode="single"
              compact
              selected={projectObjective === option}
              onSelect={() => {
                setValue("projectObjective", option, { shouldDirty: true });
                clearErrors("projectObjective");
                if (option !== "Outro") {
                  setValue("projectObjectiveOther", "");
                  clearErrors("projectObjectiveOther");
                }
              }}
            />
          ))}
        </div>

        {projectObjective === "Outro" ? (
          <div className="pt-2">
            <FieldWrapper
              id="projectObjectiveOther"
              label="Especifique o objetivo do projeto"
              required
              error={errors.projectObjectiveOther?.message}
            >
              <TextInput
                id="projectObjectiveOther"
                type="text"
                placeholder="Descreva o objetivo principal"
                hasError={Boolean(errors.projectObjectiveOther)}
                aria-invalid={Boolean(errors.projectObjectiveOther)}
                {...register("projectObjectiveOther", {
                  onChange: () => clearErrors("projectObjectiveOther"),
                })}
              />
            </FieldWrapper>
          </div>
        ) : null}
      </FieldWrapper>

      <FieldWrapper
        id="surfaceTypes"
        label="Tipo de veículo / superfície"
        required
        asFieldset
        hint="Selecione todos os tipos envolvidos."
        error={errors.surfaceTypes?.message}
      >
        <div className="grid gap-2.5 sm:grid-cols-2">
          {SURFACE_TYPE_OPTIONS.map((option) => (
            <OptionCard
              key={option}
              label={option}
              mode="multiple"
              compact
              selected={surfaceTypes.includes(option)}
              onSelect={() =>
                toggleMulti(
                  "surfaceTypes",
                  surfaceTypes,
                  option,
                  "surfaceTypesOther",
                )
              }
            />
          ))}
        </div>

        {surfaceTypes.includes("Outro") ? (
          <div className="pt-2">
            <FieldWrapper
              id="surfaceTypesOther"
              label="Qual outro veículo ou superfície?"
              required
              error={errors.surfaceTypesOther?.message}
            >
              <TextInput
                id="surfaceTypesOther"
                type="text"
                placeholder="Ex.: Embarcação, totem, máquina industrial"
                hasError={Boolean(errors.surfaceTypesOther)}
                aria-invalid={Boolean(errors.surfaceTypesOther)}
                {...register("surfaceTypesOther", {
                  onChange: () => clearErrors("surfaceTypesOther"),
                })}
              />
            </FieldWrapper>
          </div>
        ) : null}
      </FieldWrapper>

      <div className="grid gap-6 sm:grid-cols-2">
        <FieldWrapper
          id="quantity"
          label="Quantidade de veículos ou peças"
          required
          asFieldset
          error={errors.quantity?.message}
        >
          <div
            role="radiogroup"
            aria-label="Quantidade de veículos ou peças"
            className="grid grid-cols-2 gap-2.5"
          >
            {QUANTITY_OPTIONS.map((option) => (
              <OptionCard
                key={option}
                label={option}
                mode="single"
                compact
                selected={quantity === option}
                onSelect={() => {
                  setValue("quantity", option, { shouldDirty: true });
                  clearErrors("quantity");
                }}
              />
            ))}
          </div>
        </FieldWrapper>

        <FieldWrapper
          id="artworkStatus"
          label="Sobre a arte / identidade visual"
          required
          asFieldset
          error={errors.artworkStatus?.message}
        >
          <div
            role="radiogroup"
            aria-label="Sobre a arte / identidade visual"
            className="space-y-2.5"
          >
            {ARTWORK_STATUS_OPTIONS.map((option) => (
              <OptionCard
                key={option}
                label={option}
                mode="single"
                compact
                selected={artworkStatus === option}
                onSelect={() => {
                  setValue("artworkStatus", option, { shouldDirty: true });
                  clearErrors("artworkStatus");
                }}
              />
            ))}
          </div>
        </FieldWrapper>
      </div>

      <FieldWrapper
        id="projectDescription"
        label="Descreva rapidamente o que você precisa ou o problema que quer resolver"
        error={errors.projectDescription?.message}
      >
        <TextAreaInput
          id="projectDescription"
          rows={3}
          placeholder="Vou abrir uma nova unidade e quero que os três carros divulguem a empresa."
          hasError={Boolean(errors.projectDescription)}
          isFilled={Boolean(projectDescription?.trim())}
          {...register("projectDescription")}
        />
      </FieldWrapper>

      <FieldWrapper
        id="importance"
        label="Qual a importância desse projeto para o seu negócio hoje?"
        required
        asFieldset
        error={errors.importance?.message}
      >
        <div
          role="radiogroup"
          aria-label="Qual a importância desse projeto para o seu negócio hoje?"
          className="grid grid-cols-1 gap-2 sm:grid-cols-5"
        >
          {IMPORTANCE_SCALE.map((item) => {
            const selected = importance === item.value;
            return (
              <button
                key={item.value}
                type="button"
                role="radio"
                aria-checked={selected}
                onClick={() => {
                  setValue("importance", item.value, { shouldDirty: true });
                  clearErrors("importance");
                }}
                className={cn(
                  "flex flex-row items-center justify-between gap-2 rounded-xl border px-3 py-3 text-left transition-all sm:flex-col sm:items-center sm:justify-center sm:text-center focus-ring-brand",
                  selected
                    ? "border-[#111111] bg-[#111111] text-white shadow-sm"
                    : "border-[#E0E0E0] bg-white text-[#111111] hover:border-[#292929] hover:bg-[#FAFAFA]",
                )}
              >
                <span
                  className={cn(
                    "font-heading text-lg font-extrabold leading-none",
                    selected ? "text-white" : "text-[#111111]",
                  )}
                >
                  {item.value}
                </span>
                <span
                  className={cn(
                    "text-[11px] font-medium leading-tight",
                    selected ? "text-[#E5E5E5]" : "text-[#525252]",
                  )}
                >
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </FieldWrapper>
    </div>
  );
}
