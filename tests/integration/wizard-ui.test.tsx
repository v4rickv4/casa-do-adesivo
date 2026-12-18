import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QualificationWizard } from "@/components/form/QualificationWizard";

const pushMock = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: pushMock,
    replace: vi.fn(),
    prefetch: vi.fn(),
  }),
  usePathname: () => "/",
  useSearchParams: () => new URLSearchParams(),
}));

describe("QualificationWizard UI Flow", () => {
  beforeEach(() => {
    pushMock.mockReset();
    window.sessionStorage.clear();
    window.localStorage.clear();
    window.dataLayer = [];
    vi.restoreAllMocks();
  });

  it("validates steps, preserves answers when navigating back, applies Step 4 rules, and fires generate_lead only after API success", async () => {
    const user = userEvent.setup();
    render(<QualificationWizard />);

    // Step 1: Try advancing empty -> shows validation errors and scrolls to first invalid field (fullName)
    const scrollIntoViewSpy = vi.spyOn(
      window.HTMLElement.prototype,
      "scrollIntoView",
    );
    await user.click(screen.getByRole("button", { name: /continuar/i }));
    expect(screen.getByText(/informe seu nome completo/i)).toBeInTheDocument();
    await waitFor(() => {
      expect(scrollIntoViewSpy).toHaveBeenCalled();
    });
    expect(scrollIntoViewSpy.mock.instances[0]).toBe(
      document.getElementById("fullName"),
    );

    await user.type(screen.getByLabelText(/nome completo/i), "Maria Oliveira");
    await user.type(screen.getByLabelText(/whatsapp com ddd/i), "11988776655");
    expect(screen.getByLabelText(/whatsapp com ddd/i)).toHaveValue(
      "(11) 98877-6655",
    );

    // Try advancing without selecting required radio fieldset (segment) -> scrolls to #segment
    scrollIntoViewSpy.mockClear();
    await user.click(screen.getByRole("button", { name: /continuar/i }));
    expect(
      screen.getByText(/selecione o segmento da empresa/i),
    ).toBeInTheDocument();
    await waitFor(() => {
      expect(scrollIntoViewSpy).toHaveBeenCalled();
    });
    expect(scrollIntoViewSpy.mock.instances[0]).toBe(
      document.getElementById("segment"),
    );

    await user.click(screen.getByRole("radio", { name: "Comércio e varejo" }));
    await user.click(screen.getByRole("button", { name: /continuar/i }));

    // Step 2: Sua necessidade (non-vehicle surface so Step 5 skips vehicle availability)
    await user.click(
      await screen.findByRole("checkbox", { name: "Fachada, lona ou placa" }),
    );
    await user.click(
      screen.getByRole("radio", {
        name: "Divulgar a marca / gerar mais clientes",
      }),
    );
    await user.click(
      screen.getByRole("checkbox", {
        name: "Fachada / Parede / Vitrine externa",
      }),
    );
    await user.click(screen.getByRole("radio", { name: "1" }));
    await user.click(
      screen.getByRole("radio", { name: "Já tenho a arte pronta para aplicação" }),
    );
    await user.click(screen.getByRole("radio", { name: /5\s*prioridade máxima/i }));
    await user.click(screen.getByRole("button", { name: /continuar/i }));

    // Step 3: Investimento
    await user.click(
      await screen.findByRole("radio", {
        name: "Sim, valor definido e aprovado",
      }),
    );
    await user.click(
      screen.getByRole("radio", { name: "R$ 5.000 a R$ 15.000" }),
    );
    await user.click(
      screen.getByRole("radio", { name: "À vista (PIX / transferência)" }),
    );
    await user.click(screen.getByRole("button", { name: /continuar/i }));

    // Step 4: Decisão — verify auto-fill & exclusivity rule
    await user.click(
      await screen.findByRole("radio", { name: "Eu decido sozinho(a)" }),
    );
    expect(
      screen.getByRole("checkbox", { name: "Ninguém, só eu" }),
    ).toHaveAttribute("aria-checked", "true");

    // Switching to another approver automatically unchecks "Ninguém, só eu" and shows approver contact
    await user.click(screen.getByRole("checkbox", { name: "Compras" }));
    expect(
      screen.getByRole("checkbox", { name: "Ninguém, só eu" }),
    ).toHaveAttribute("aria-checked", "false");
    expect(
      screen.getByLabelText(/nome e contato de quem aprova/i),
    ).toBeInTheDocument();

    // Go back to Step 3 and verify preserved answer, then advance back to Step 4
    await user.click(screen.getByRole("button", { name: /voltar/i }));
    const preservedBudget = await screen.findByRole("radio", {
      name: "Sim, valor definido e aprovado",
    });
    expect(preservedBudget).toHaveAttribute("aria-checked", "true");
    await user.click(screen.getByRole("button", { name: /continuar/i }));

    await user.click(
      await screen.findByRole("radio", { name: "Não, é direto" }),
    );
    await user.click(screen.getByRole("button", { name: /continuar/i }));

    // Step 5: Prazo e finalização (non-vehicle => vehicleAvailability not required)
    await user.click(
      await screen.findByRole("radio", { name: "Em até 15 dias" }),
    );
    expect(
      screen.queryByRole("radiogroup", {
        name: /disponibilidade para deixar/i,
      }),
    ).not.toBeInTheDocument();

    // Authorization checkbox starts unchecked
    const authCheckbox = screen.getByRole("checkbox", {
      name: /autorizo a casa do adesivo/i,
    });
    expect(authCheckbox).toHaveAttribute("aria-checked", "false");
    await user.click(authCheckbox);

    // Mock partial note failure first -> must NOT fire generate_lead and must carry recoveryToken on retry
    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            success: false,
            code: "KOMMO_NOTE_PARTIAL_FAILURE",
            message: "Erro simulado de integração.",
            recoveryToken: "signed_recovery_token_abc",
          }),
          { status: 502 },
        ),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            success: true,
            mode: "production",
            protocol: "CDA-20261217-TEST01",
            clientName: "Maria Oliveira",
            submissionId: "sub_ui_12345678",
            eventId: "evt_ui_12345678",
            recovered: true,
            noteCreated: true,
            nextSteps: ["Passo 1"],
          }),
          { status: 200 },
        ),
      );

    await user.click(
      screen.getByRole("button", { name: /solicitar minha proposta/i }),
    );
    await screen.findByText(/erro simulado de integração/i);
    expect(
      (window.dataLayer ?? []).some((e) => e.event === "generate_lead"),
    ).toBe(false);

    // Retry submit -> sends recoveryToken, succeeds, and fires generate_lead once
    await user.click(
      screen.getByRole("button", { name: /solicitar minha proposta/i }),
    );

    await waitFor(() => {
      expect(pushMock).toHaveBeenCalledWith("/obrigado");
    });

    expect(fetchSpy).toHaveBeenCalledTimes(2);
    const secondBody = JSON.parse(
      String(fetchSpy.mock.calls[1]?.[1]?.body ?? "{}"),
    ) as { meta?: { recoveryToken?: string; submissionId?: string } };
    expect(secondBody.meta?.recoveryToken).toBe("signed_recovery_token_abc");
    const firstBody = JSON.parse(
      String(fetchSpy.mock.calls[0]?.[1]?.body ?? "{}"),
    ) as { meta?: { submissionId?: string } };
    expect(secondBody.meta?.submissionId).toBe(firstBody.meta?.submissionId);
    const generateLeadEvents = (window.dataLayer ?? []).filter(
      (e) => e.event === "generate_lead",
    );
    expect(generateLeadEvents).toHaveLength(1);
    // Ensure NO PII in dataLayer
    expect(JSON.stringify(window.dataLayer)).not.toContain("Maria Oliveira");
    expect(JSON.stringify(window.dataLayer)).not.toContain("98877");
  });
});
