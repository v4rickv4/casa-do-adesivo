"use client";

import type { UseFormReturn } from "react-hook-form";
import {
  DECISION_ROLE_OPTIONS,
  FORMAL_HIRING_PROCESS_OPTIONS,
  OTHER_APPROVERS_OPTIONS,
  requiresApproverContact,
} from "@/config/form.config";
import { FieldWrapper } from "@/components/ui/FieldWrapper";
import { OptionCard } from "@/components/ui/OptionCard";
import { TextInput } from "@/components/ui/TextInput";
import type { QualificationFormValues } from "@/types/form";

interface StepProps {
  form: UseFormReturn<QualificationFormValues>;
}

export function Step4Decision({ form }: StepProps) {
  const {
    register,
    watch,
    setValue,
    clearErrors,
    formState: { errors },
  } = form;

  const decisionRole = watch("decisionRole");
  const otherApprovers = watch("otherApprovers");
  const approverContact = watch("approverContact");
  const formalHiringProcess = watch("formalHiringProcess");

  const showApproverContact = requiresApproverContact(
    decisionRole,
    otherApprovers,
  );

  const handleDecisionRoleSelect = (option: string) => {
    setValue("decisionRole", option, { shouldDirty: true });
    clearErrors("decisionRole");

    if (option === "Eu decido sozinho(a)") {
      setValue("otherApprovers", ["Ninguém, só eu"], { shouldDirty: true });
      setValue("otherApproversOther", "");
      clearErrors("otherApprovers");
      clearErrors("otherApproversOther");
    }
  };

  const handleOtherApproverToggle = (option: string) => {
    if (option === "Ninguém, só eu") {
      const alreadyOnlyMe =
        otherApprovers.length === 1 && otherApprovers[0] === "Ninguém, só eu";
      const next = alreadyOnlyMe ? [] : ["Ninguém, só eu"];
      setValue("otherApprovers", next, { shouldDirty: true });
      setValue("otherApproversOther", "");
      clearErrors("otherApprovers");
      clearErrors("otherApproversOther");
      return;
    }

    const withoutOnlyMe = otherApprovers.filter(
      (item) => item !== "Ninguém, só eu",
    );
    const exists = withoutOnlyMe.includes(option);
    const next = exists
      ? withoutOnlyMe.filter((item) => item !== option)
      : [...withoutOnlyMe, option];

    setValue("otherApprovers", next, { shouldDirty: true });
    clearErrors("otherApprovers");
    if (!next.includes("Outro")) {
      setValue("otherApproversOther", "");
      clearErrors("otherApproversOther");
    }
  };

  return (
    <div className="space-y-6">
      <FieldWrapper
        id="decisionRole"
        label="Qual é o seu papel na decisão de compra?"
        required
        asFieldset
        error={errors.decisionRole?.message}
      >
        <div
          role="radiogroup"
          aria-label="Qual é o seu papel na decisão de compra?"
          className="space-y-2.5"
        >
          {DECISION_ROLE_OPTIONS.map((option) => (
            <OptionCard
              key={option}
              label={option}
              mode="single"
              selected={decisionRole === option}
              onSelect={() => handleDecisionRoleSelect(option)}
            />
          ))}
        </div>
      </FieldWrapper>

      <FieldWrapper
        id="otherApprovers"
        label="Quem mais precisa aprovar?"
        required
        asFieldset
        hint="Selecione todas as pessoas ou áreas envolvidas na aprovação."
        error={errors.otherApprovers?.message}
      >
        <div className="grid gap-2.5 sm:grid-cols-2">
          {OTHER_APPROVERS_OPTIONS.map((option) => (
            <OptionCard
              key={option}
              label={option}
              mode="multiple"
              compact
              selected={otherApprovers.includes(option)}
              onSelect={() => handleOtherApproverToggle(option)}
            />
          ))}
        </div>

        {otherApprovers.includes("Outro") ? (
          <div className="pt-2">
            <FieldWrapper
              id="otherApproversOther"
              label="Quem mais aprova?"
              required
              error={errors.otherApproversOther?.message}
            >
              <TextInput
                id="otherApproversOther"
                type="text"
                placeholder="Informe o cargo ou setor responsável"
                hasError={Boolean(errors.otherApproversOther)}
                aria-invalid={Boolean(errors.otherApproversOther)}
                {...register("otherApproversOther", {
                  onChange: () => clearErrors("otherApproversOther"),
                })}
              />
            </FieldWrapper>
          </div>
        ) : null}
      </FieldWrapper>

      {showApproverContact ? (
        <FieldWrapper
          id="approverContact"
          label="Nome e contato de quem aprova"
          hint="Caso queira incluir o decisor na apresentação da proposta."
          error={errors.approverContact?.message}
        >
          <TextInput
            id="approverContact"
            type="text"
            placeholder="Ex.: Maria Souza — (11) 98888-7777"
            hasError={Boolean(errors.approverContact)}
            isFilled={Boolean(approverContact?.trim())}
            {...register("approverContact")}
          />
        </FieldWrapper>
      ) : null}

      <FieldWrapper
        id="formalHiringProcess"
        label="Existe algum processo formal de contratação?"
        required
        asFieldset
        error={errors.formalHiringProcess?.message}
      >
        <div
          role="radiogroup"
          aria-label="Existe algum processo formal de contratação?"
          className="space-y-2.5"
        >
          {FORMAL_HIRING_PROCESS_OPTIONS.map((option) => (
            <OptionCard
              key={option}
              label={option}
              mode="single"
              selected={formalHiringProcess === option}
              onSelect={() => {
                setValue("formalHiringProcess", option, { shouldDirty: true });
                clearErrors("formalHiringProcess");
              }}
            />
          ))}
        </div>
      </FieldWrapper>
    </div>
  );
}
