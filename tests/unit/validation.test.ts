import { describe, expect, it } from "vitest";
import { DEFAULT_FORM_VALUES } from "@/config/form.config";
import { validateStepData } from "@/lib/validation/form-schema";

describe("5-Step Form Zod Validation", () => {
  it("blocks Step 1 when required fields are empty or invalid", () => {
    const res = validateStepData("contact", {
      ...DEFAULT_FORM_VALUES,
      fullName: "João",
      whatsapp: "11999",
      email: "invalid-email",
      segment: "",
    });
    expect(res.success).toBe(false);
    if (!res.success) {
      expect(res.fieldErrors.fullName).toBeTruthy();
      expect(res.fieldErrors.whatsapp).toBeTruthy();
      expect(res.fieldErrors.email).toBeTruthy();
      expect(res.fieldErrors.segment).toBeTruthy();
    }
  });

  it("allows Step 1 optional fields to be blank and requires 'Outros' detail", () => {
    const missingOther = validateStepData("contact", {
      ...DEFAULT_FORM_VALUES,
      fullName: "João Silva",
      whatsapp: "(11) 99988-7766",
      segment: "Outros",
      segmentOther: "",
    });
    expect(missingOther.success).toBe(false);

    const valid = validateStepData("contact", {
      ...DEFAULT_FORM_VALUES,
      fullName: "João Silva",
      whatsapp: "(11) 99988-7766",
      segment: "Outros",
      segmentOther: "Eventos esportivos",
    });
    expect(valid.success).toBe(true);
  });

  it("validates Step 2 multi-select, conditional 'Outro', and 1-5 importance scale", () => {
    const invalid = validateStepData("need", {
      ...DEFAULT_FORM_VALUES,
      services: ["Outro"],
      servicesOther: "",
      projectObjective: "Divulgar a marca / gerar mais clientes",
      surfaceTypes: ["Carro"],
      quantity: "2 a 5",
      artworkStatus: "Já tenho a arte pronta para aplicação",
      importance: null,
    });
    expect(invalid.success).toBe(false);
    if (!invalid.success) {
      expect(invalid.fieldErrors.servicesOther).toBeTruthy();
      expect(invalid.fieldErrors.importance).toBeTruthy();
    }

    const valid = validateStepData("need", {
      ...DEFAULT_FORM_VALUES,
      services: ["Envelopamento total", "Outro"],
      servicesOther: "Adesivo refletivo especial",
      projectObjective: "Divulgar a marca / gerar mais clientes",
      surfaceTypes: ["Carro", "Utilitário / Van"],
      quantity: "2 a 5",
      artworkStatus: "Já tenho a arte pronta para aplicação",
      importance: 5,
    });
    expect(valid.success).toBe(true);
  });

  it("validates Step 5 past dates, contact authorization, and vehicle availability rules", () => {
    const pastDateResult = validateStepData("deadline", {
      ...DEFAULT_FORM_VALUES,
      surfaceTypes: ["Fachada / Parede / Vitrine externa"],
      desiredDeadline: "Em até 15 dias",
      deadlineDate: "2020-01-01",
      contactAuthorization: false,
    });
    expect(pastDateResult.success).toBe(false);
    if (!pastDateResult.success) {
      expect(pastDateResult.fieldErrors.deadlineDate).toBeTruthy();
      expect(pastDateResult.fieldErrors.contactAuthorization).toBeTruthy();
      // Non-vehicle surface does NOT require vehicleAvailability
      expect(pastDateResult.fieldErrors.vehicleAvailability).toBeUndefined();
    }

    const vehicleMissingAvailability = validateStepData("deadline", {
      ...DEFAULT_FORM_VALUES,
      surfaceTypes: ["Carro"],
      desiredDeadline: "Urgente — até 7 dias",
      vehicleAvailability: "",
      contactAuthorization: true,
    });
    expect(vehicleMissingAvailability.success).toBe(false);
    if (!vehicleMissingAvailability.success) {
      expect(vehicleMissingAvailability.fieldErrors.vehicleAvailability).toBeTruthy();
    }

    const nonVehicleValid = validateStepData("deadline", {
      ...DEFAULT_FORM_VALUES,
      surfaceTypes: ["Fachada / Parede / Vitrine externa"],
      desiredDeadline: "Em até 30 dias",
      vehicleAvailability: "",
      contactAuthorization: true,
    });
    expect(nonVehicleValid.success).toBe(true);
  });
});
