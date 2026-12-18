"use client";

import type { UseFormReturn } from "react-hook-form";
import {
  BUDGET_DEFINED_OPTIONS,
  INVESTMENT_RANGE_OPTIONS,
  PAYMENT_METHOD_OPTIONS,
} from "@/config/form.config";
import { FieldWrapper } from "@/components/ui/FieldWrapper";
import { OptionCard } from "@/components/ui/OptionCard";
import type { QualificationFormValues } from "@/types/form";

interface StepProps {
  form: UseFormReturn<QualificationFormValues>;
}

export function Step3Investment({ form }: StepProps) {
  const {
    watch,
    setValue,
    clearErrors,
    formState: { errors },
  } = form;

  const hasBudgetDefined = watch("hasBudgetDefined");
  const investmentRange = watch("investmentRange");
  const paymentMethod = watch("paymentMethod");

  return (
    <div className="space-y-6">
      <FieldWrapper
        id="hasBudgetDefined"
        label="Você já tem um orçamento definido para este projeto?"
        required
        asFieldset
        error={errors.hasBudgetDefined?.message}
      >
        <div
          role="radiogroup"
          aria-label="Você já tem um orçamento definido para este projeto?"
          className="space-y-2.5"
        >
          {BUDGET_DEFINED_OPTIONS.map((option) => (
            <OptionCard
              key={option}
              label={option}
              mode="single"
              selected={hasBudgetDefined === option}
              onSelect={() => {
                setValue("hasBudgetDefined", option, { shouldDirty: true });
                clearErrors("hasBudgetDefined");
              }}
            />
          ))}
        </div>
      </FieldWrapper>

      <FieldWrapper
        id="investmentRange"
        label="Faixa de investimento prevista"
        required
        asFieldset
        hint="Essa referência nos ajuda a indicar os materiais e acabamentos mais adequados."
        error={errors.investmentRange?.message}
      >
        <div
          role="radiogroup"
          aria-label="Faixa de investimento prevista"
          className="grid gap-2.5 sm:grid-cols-2"
        >
          {INVESTMENT_RANGE_OPTIONS.map((option) => (
            <OptionCard
              key={option}
              label={option}
              mode="single"
              selected={investmentRange === option}
              onSelect={() => {
                setValue("investmentRange", option, { shouldDirty: true });
                clearErrors("investmentRange");
              }}
            />
          ))}
        </div>
      </FieldWrapper>

      <FieldWrapper
        id="paymentMethod"
        label="Forma de pagamento preferida"
        required
        asFieldset
        error={errors.paymentMethod?.message}
      >
        <div
          role="radiogroup"
          aria-label="Forma de pagamento preferida"
          className="grid gap-2.5 sm:grid-cols-2"
        >
          {PAYMENT_METHOD_OPTIONS.map((option) => (
            <OptionCard
              key={option}
              label={option}
              mode="single"
              selected={paymentMethod === option}
              onSelect={() => {
                setValue("paymentMethod", option, { shouldDirty: true });
                clearErrors("paymentMethod");
              }}
            />
          ))}
        </div>
      </FieldWrapper>
    </div>
  );
}
