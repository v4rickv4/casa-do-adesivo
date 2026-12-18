import { z } from "zod";
import {
  ARTWORK_STATUS_OPTIONS,
  BUDGET_DEFINED_OPTIONS,
  DEADLINE_REASON_OPTIONS,
  DECISION_ROLE_OPTIONS,
  DESIRED_DEADLINE_OPTIONS,
  FORMAL_HIRING_PROCESS_OPTIONS,
  HOW_DID_YOU_HEAR_OPTIONS,
  INVESTMENT_RANGE_OPTIONS,
  OTHER_APPROVERS_OPTIONS,
  PAYMENT_METHOD_OPTIONS,
  PROJECT_OBJECTIVE_OPTIONS,
  QUANTITY_OPTIONS,
  SEGMENT_OPTIONS,
  SERVICE_OPTIONS,
  SURFACE_TYPE_OPTIONS,
  VEHICLE_AVAILABILITY_OPTIONS,
  projectInvolvesVehicle,
} from "@/config/form.config";
import { isValidBrazilianPhone } from "@/lib/utils/phone";
import {
  normalizeEmail,
  sanitizeMultilineText,
  sanitizeText,
} from "./sanitize";
import type { StepId } from "@/types/form";

function getTodayIsoDate(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export const step1BaseSchema = z.object({
  fullName: z
    .string()
    .transform((v) => sanitizeText(v, 140))
    .refine((v) => v.length >= 3, "Informe seu nome completo.")
    .refine(
      (v) => v.split(" ").filter(Boolean).length >= 2,
      "Informe nome e sobrenome.",
    ),
  company: z
    .string()
    .transform((v) => sanitizeText(v, 140))
    .optional()
    .default(""),
  role: z
    .string()
    .transform((v) => sanitizeText(v, 100))
    .optional()
    .default(""),
  whatsapp: z
    .string()
    .transform((v) => sanitizeText(v, 30))
    .refine(
      (v) => isValidBrazilianPhone(v),
      "Informe um WhatsApp válido com DDD (ex.: (11) 99999-9999).",
    ),
  email: z
    .string()
    .transform((v) => normalizeEmail(v))
    .refine(
      (v) => v === "" || z.string().email().safeParse(v).success,
      "Informe um e-mail válido.",
    )
    .optional()
    .default(""),
  segment: z
    .string()
    .refine(
      (v) => (SEGMENT_OPTIONS as readonly string[]).includes(v),
      "Selecione o segmento da empresa.",
    ),
  segmentOther: z
    .string()
    .transform((v) => sanitizeText(v, 120))
    .optional()
    .default(""),
  howDidYouHear: z
    .string()
    .refine(
      (v) => v === "" || (HOW_DID_YOU_HEAR_OPTIONS as readonly string[]).includes(v),
      "Selecione uma opção válida.",
    )
    .optional()
    .default(""),
  howDidYouHearOther: z
    .string()
    .transform((v) => sanitizeText(v, 120))
    .optional()
    .default(""),
});

export const step2BaseSchema = z.object({
  services: z
    .array(z.string())
    .refine(
      (arr) =>
        arr.length >= 1 &&
        arr.every((item) => (SERVICE_OPTIONS as readonly string[]).includes(item)),
      "Selecione pelo menos um serviço.",
    ),
  servicesOther: z
    .string()
    .transform((v) => sanitizeText(v, 160))
    .optional()
    .default(""),
  projectObjective: z
    .string()
    .refine(
      (v) => (PROJECT_OBJECTIVE_OPTIONS as readonly string[]).includes(v),
      "Selecione o principal objetivo do projeto.",
    ),
  projectObjectiveOther: z
    .string()
    .transform((v) => sanitizeText(v, 160))
    .optional()
    .default(""),
  surfaceTypes: z
    .array(z.string())
    .refine(
      (arr) =>
        arr.length >= 1 &&
        arr.every((item) =>
          (SURFACE_TYPE_OPTIONS as readonly string[]).includes(item),
        ),
      "Selecione pelo menos um tipo de veículo ou superfície.",
    ),
  surfaceTypesOther: z
    .string()
    .transform((v) => sanitizeText(v, 160))
    .optional()
    .default(""),
  quantity: z
    .string()
    .refine(
      (v) => (QUANTITY_OPTIONS as readonly string[]).includes(v),
      "Selecione a quantidade de veículos ou peças.",
    ),
  artworkStatus: z
    .string()
    .refine(
      (v) => (ARTWORK_STATUS_OPTIONS as readonly string[]).includes(v),
      "Informe a situação da arte / identidade visual.",
    ),
  projectDescription: z
    .string()
    .transform((v) => sanitizeMultilineText(v, 1500))
    .optional()
    .default(""),
  importance: z
    .number({
      error: "Selecione a importância do projeto de 1 a 5.",
    })
    .int()
    .min(1, "Selecione uma nota de 1 a 5.")
    .max(5, "Selecione uma nota de 1 a 5.")
    .nullable()
    .refine((v): v is number => v !== null && v >= 1 && v <= 5, {
      message: "Selecione a importância do projeto de 1 a 5.",
    }),
});

export const step3BaseSchema = z.object({
  hasBudgetDefined: z
    .string()
    .refine(
      (v) => (BUDGET_DEFINED_OPTIONS as readonly string[]).includes(v),
      "Informe se você já tem um orçamento definido.",
    ),
  investmentRange: z
    .string()
    .refine(
      (v) => (INVESTMENT_RANGE_OPTIONS as readonly string[]).includes(v),
      "Selecione a faixa de investimento prevista.",
    ),
  paymentMethod: z
    .string()
    .refine(
      (v) => (PAYMENT_METHOD_OPTIONS as readonly string[]).includes(v),
      "Selecione a forma de pagamento preferida.",
    ),
});

export const step4BaseSchema = z.object({
  decisionRole: z
    .string()
    .refine(
      (v) => (DECISION_ROLE_OPTIONS as readonly string[]).includes(v),
      "Informe o seu papel na decisão de compra.",
    ),
  otherApprovers: z
    .array(z.string())
    .refine(
      (arr) =>
        arr.length >= 1 &&
        arr.every((item) =>
          (OTHER_APPROVERS_OPTIONS as readonly string[]).includes(item),
        ),
      "Informe quem mais precisa aprovar.",
    ),
  otherApproversOther: z
    .string()
    .transform((v) => sanitizeText(v, 140))
    .optional()
    .default(""),
  approverContact: z
    .string()
    .transform((v) => sanitizeText(v, 180))
    .optional()
    .default(""),
  formalHiringProcess: z
    .string()
    .refine(
      (v) => (FORMAL_HIRING_PROCESS_OPTIONS as readonly string[]).includes(v),
      "Informe se existe processo formal de contratação.",
    ),
});

export const step5BaseSchema = z.object({
  desiredDeadline: z
    .string()
    .refine(
      (v) => (DESIRED_DEADLINE_OPTIONS as readonly string[]).includes(v),
      "Selecione o prazo desejado para o serviço.",
    ),
  deadlineDate: z
    .string()
    .transform((v) => sanitizeText(v, 20))
    .refine(
      (v) => {
        if (!v) return true;
        if (!/^\d{4}-\d{2}-\d{2}$/.test(v)) return false;
        return v >= getTodayIsoDate();
      },
      "A data limite não pode ser anterior à data atual.",
    )
    .optional()
    .default(""),
  deadlineReason: z
    .string()
    .refine(
      (v) =>
        v === "" || (DEADLINE_REASON_OPTIONS as readonly string[]).includes(v),
      "Selecione um motivo válido.",
    )
    .optional()
    .default(""),
  deadlineReasonOther: z
    .string()
    .transform((v) => sanitizeText(v, 140))
    .optional()
    .default(""),
  vehicleAvailability: z
    .string()
    .optional()
    .default(""),
  contactAuthorization: z
    .boolean()
    .refine(
      (v) => v === true,
      "É necessário autorizar o contato para solicitar sua proposta.",
    ),
  websiteUrl: z
    .string()
    .max(200)
    .optional()
    .default(""),
});

export const fullFormSchema = step1BaseSchema
  .merge(step2BaseSchema)
  .merge(step3BaseSchema)
  .merge(step4BaseSchema)
  .merge(step5BaseSchema)
  .superRefine((data, ctx) => {
    if (data.segment === "Outros" && !data.segmentOther?.trim()) {
      ctx.addIssue({
        code: "custom",
        path: ["segmentOther"],
        message: "Especifique o segmento da empresa.",
      });
    }
    if (data.howDidYouHear === "Outro" && !data.howDidYouHearOther?.trim()) {
      ctx.addIssue({
        code: "custom",
        path: ["howDidYouHearOther"],
        message: "Informe como conheceu a Em Foco.",
      });
    }
    if (data.services.includes("Outro") && !data.servicesOther?.trim()) {
      ctx.addIssue({
        code: "custom",
        path: ["servicesOther"],
        message: "Especifique qual serviço você procura.",
      });
    }
    if (
      data.projectObjective === "Outro" &&
      !data.projectObjectiveOther?.trim()
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["projectObjectiveOther"],
        message: "Especifique o objetivo do projeto.",
      });
    }
    if (data.surfaceTypes.includes("Outro") && !data.surfaceTypesOther?.trim()) {
      ctx.addIssue({
        code: "custom",
        path: ["surfaceTypesOther"],
        message: "Especifique o tipo de veículo ou superfície.",
      });
    }
    if (
      data.otherApprovers.includes("Outro") &&
      !data.otherApproversOther?.trim()
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["otherApproversOther"],
        message: "Especifique quem mais precisa aprovar.",
      });
    }
    if (
      data.otherApprovers.includes("Ninguém, só eu") &&
      data.otherApprovers.length > 1
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["otherApprovers"],
        message: "Se ninguém mais aprova, selecione apenas 'Ninguém, só eu'.",
      });
    }
    if (
      data.deadlineReason === "Outro" &&
      !data.deadlineReasonOther?.trim()
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["deadlineReasonOther"],
        message: "Especifique o que está motivando esse prazo.",
      });
    }

    const needsVehicleAvailability = projectInvolvesVehicle(data.surfaceTypes);
    if (needsVehicleAvailability) {
      if (
        !(VEHICLE_AVAILABILITY_OPTIONS as readonly string[]).includes(
          data.vehicleAvailability,
        )
      ) {
        ctx.addIssue({
          code: "custom",
          path: ["vehicleAvailability"],
          message:
            "Informe a disponibilidade para deixar o(s) veículo(s) na Em Foco.",
        });
      }
    }
  });

export function validateStepData(
  stepId: StepId,
  values: unknown,
): { success: true } | { success: false; fieldErrors: Record<string, string> } {
  const data = values as Record<string, unknown>;
  let result:
    | { success: true; data: unknown }
    | { success: false; error: z.ZodError };

  if (stepId === "contact") {
    result = step1BaseSchema
      .superRefine((d, ctx) => {
        if (d.segment === "Outros" && !d.segmentOther?.trim()) {
          ctx.addIssue({
            code: "custom",
            path: ["segmentOther"],
            message: "Especifique o segmento da empresa.",
          });
        }
        if (d.howDidYouHear === "Outro" && !d.howDidYouHearOther?.trim()) {
          ctx.addIssue({
            code: "custom",
            path: ["howDidYouHearOther"],
            message: "Informe como conheceu a Em Foco.",
          });
        }
      })
      .safeParse(data);
  } else if (stepId === "need") {
    result = step2BaseSchema
      .superRefine((d, ctx) => {
        if (d.services.includes("Outro") && !d.servicesOther?.trim()) {
          ctx.addIssue({
            code: "custom",
            path: ["servicesOther"],
            message: "Especifique qual serviço você procura.",
          });
        }
        if (
          d.projectObjective === "Outro" &&
          !d.projectObjectiveOther?.trim()
        ) {
          ctx.addIssue({
            code: "custom",
            path: ["projectObjectiveOther"],
            message: "Especifique o objetivo do projeto.",
          });
        }
        if (d.surfaceTypes.includes("Outro") && !d.surfaceTypesOther?.trim()) {
          ctx.addIssue({
            code: "custom",
            path: ["surfaceTypesOther"],
            message: "Especifique o tipo de veículo ou superfície.",
          });
        }
      })
      .safeParse(data);
  } else if (stepId === "investment") {
    result = step3BaseSchema.safeParse(data);
  } else if (stepId === "decision") {
    result = step4BaseSchema
      .superRefine((d, ctx) => {
        if (
          d.otherApprovers.includes("Outro") &&
          !d.otherApproversOther?.trim()
        ) {
          ctx.addIssue({
            code: "custom",
            path: ["otherApproversOther"],
            message: "Especifique quem mais precisa aprovar.",
          });
        }
      })
      .safeParse(data);
  } else {
    result = step5BaseSchema
      .superRefine((d, ctx) => {
        if (d.deadlineReason === "Outro" && !d.deadlineReasonOther?.trim()) {
          ctx.addIssue({
            code: "custom",
            path: ["deadlineReasonOther"],
            message: "Especifique o que está motivando esse prazo.",
          });
        }
        const surfaceTypes = Array.isArray(data.surfaceTypes)
          ? (data.surfaceTypes as string[])
          : [];
        if (
          projectInvolvesVehicle(surfaceTypes) &&
          !(VEHICLE_AVAILABILITY_OPTIONS as readonly string[]).includes(
            d.vehicleAvailability,
          )
        ) {
          ctx.addIssue({
            code: "custom",
            path: ["vehicleAvailability"],
            message:
              "Informe a disponibilidade para deixar o(s) veículo(s) na Em Foco.",
          });
        }
      })
      .safeParse(data);
  }

  if (result.success) {
    return { success: true };
  }

  const fieldErrors: Record<string, string> = {};
  for (const issue of result.error.issues) {
    const field = String(issue.path[0] ?? "form");
    if (!fieldErrors[field]) {
      fieldErrors[field] = issue.message;
    }
  }
  return { success: false, fieldErrors };
}

export const submissionPayloadSchema = z.object({
  form: fullFormSchema,
  tracking: z.object({
    firstTouch: z
      .object({
        params: z.record(z.string(), z.string().max(300).optional()),
        landingPage: z.string().max(1000),
        referrer: z.string().max(1000),
        capturedAt: z.string().max(64),
        channel: z.string().max(80),
        normalizedSource: z.string().max(100).optional(),
      })
      .nullable(),
    lastNonDirectTouch: z
      .object({
        params: z.record(z.string(), z.string().max(300).optional()),
        landingPage: z.string().max(1000),
        referrer: z.string().max(1000),
        capturedAt: z.string().max(64),
        channel: z.string().max(80),
        normalizedSource: z.string().max(100).optional(),
      })
      .nullable(),
    currentTouch: z.object({
      params: z.record(z.string(), z.string().max(300).optional()),
      landingPage: z.string().max(1000),
      referrer: z.string().max(1000),
      capturedAt: z.string().max(64),
      channel: z.string().max(80),
      normalizedSource: z.string().max(100).optional(),
    }),
    conversionPage: z.string().max(1000),
    conversionAt: z.string().max(64),
    effectiveChannel: z.string().max(80),
    effectiveParams: z.record(z.string(), z.string().max(300).optional()),
    attributionWindowDays: z.number().int().min(1).max(365),
  }),
  meta: z.object({
    submissionId: z
      .string()
      .min(8)
      .max(100)
      .regex(/^[a-zA-Z0-9_-]+$/),
    eventId: z
      .string()
      .min(8)
      .max(100)
      .regex(/^[a-zA-Z0-9_-]+$/),
    submittedAt: z.string().max(64),
    authorizationAt: z.string().max(64),
    authorizationTermVersion: z.string().max(40),
    formVersion: z.string().max(40),
    turnstileToken: z.string().max(2048).optional(),
    recoveryToken: z.string().max(512).optional(),
  }),
});
