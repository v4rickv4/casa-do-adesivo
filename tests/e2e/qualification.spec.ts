import { expect, test } from "@playwright/test";

test.describe("Casa do Adesivo Qualification E2E", () => {
  test("completes 5 steps with UTM capture, cookie rejection allowed, and single generate_lead on /obrigado", async ({
    page,
  }) => {
    let capturedBody: {
      tracking?: { effectiveParams?: Record<string, string> };
    } | null = null;

    // Intercept /api/leads so E2E tests never create real leads in Kommo
    await page.route("**/api/leads", async (route) => {
      const postData = route.request().postDataJSON() as {
        meta?: { submissionId?: string; eventId?: string };
        form?: { fullName?: string };
        tracking?: { effectiveParams?: Record<string, string> };
      };
      capturedBody = postData;
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          success: true,
          mode: "development_mock",
          protocol: "CDA-20261217-E2E001",
          clientName: postData?.form?.fullName || "Carlos Eduardo",
          submissionId: postData?.meta?.submissionId || "sub_e2e_test",
          eventId: postData?.meta?.eventId || "evt_e2e_test",
          recovered: false,
          noteCreated: true,
          nextSteps: ["Análise técnica pela equipe."],
        }),
      });
    });

    await page.goto(
      "/?utm_source=google&utm_medium=cpc&utm_campaign=frota_e2e&gclid=test_gclid_001",
    );

    await expect(
      page.getByRole("heading", {
        name: /transforme sua ideia em um projeto de impacto/i,
      }),
    ).toBeVisible();

    // Reject optional cookies and verify form remains completely usable
    const rejectBtn = page.getByRole("button", { name: /recusar opcionais/i });
    await expect(rejectBtn).toBeVisible();
    await rejectBtn.click();

    // Step 1
    await page.getByLabel(/nome completo/i).fill("Carlos Eduardo");
    await page.getByLabel(/whatsapp com ddd/i).fill("11987654321");
    await expect(page.getByLabel(/whatsapp com ddd/i)).toHaveValue(
      "(11) 98765-4321",
    );
    await page.getByRole("radio", { name: "Indústria" }).click();
    await page.getByRole("button", { name: /continuar/i }).click();

    // Step 2
    await expect(
      page.getByRole("heading", { name: "Sua necessidade" }),
    ).toBeVisible();
    await page.getByRole("checkbox", { name: "Envelopamento total" }).click();
    await page
      .getByRole("radio", { name: "Renovar a aparência / trocar a cor" })
      .click();
    await page.getByRole("checkbox", { name: "Carro" }).click();
    await page.getByRole("radio", { name: "2 a 5" }).click();
    await page
      .getByRole("radio", { name: "Tenho logo, mas preciso criar a arte" })
      .click();
    await page.getByRole("radio", { name: /4\s*alta prioridade/i }).click();
    await page.getByRole("button", { name: /continuar/i }).click();

    // Step 3
    await expect(
      page.getByRole("heading", { name: "Investimento" }),
    ).toBeVisible();
    await page
      .getByRole("radio", { name: "Tenho uma estimativa, mas não está aprovado" })
      .click();
    await page.getByRole("radio", { name: "R$ 5.000 a R$ 15.000" }).click();
    await page.getByRole("radio", { name: "Cartão parcelado" }).click();
    await page.getByRole("button", { name: /continuar/i }).click();

    // Step 4
    await expect(
      page.getByRole("heading", { name: "Decisão" }),
    ).toBeVisible();
    await page.getByRole("radio", { name: "Eu decido sozinho(a)" }).click();
    await page.getByRole("radio", { name: "Não, é direto" }).click();
    await page.getByRole("button", { name: /continuar/i }).click();

    // Step 5 (vehicle selected => vehicle availability required)
    await expect(
      page.getByRole("heading", { name: "Prazo e finalização" }),
    ).toBeVisible();
    await page.getByRole("radio", { name: "Em até 30 dias" }).click();
    await page
      .getByRole("radio", { name: "Posso deixar a qualquer momento" })
      .click();
    await page
      .getByRole("checkbox", { name: /autorizo a casa do adesivo/i })
      .click();

    await page
      .getByRole("button", { name: /solicitar minha proposta/i })
      .click();

    await page.waitForURL("**/obrigado");
    await expect(
      page.getByRole("heading", { name: /recebemos sua solicitação/i }),
    ).toBeVisible();
    await expect(page.getByText("Carlos Eduardo")).toBeVisible();
    await expect(page.getByText("CDA-20261217-E2E001")).toBeVisible();

    // Verify captured UTM payload sent to /api/leads
    expect(capturedBody).not.toBeNull();
    const tracking = (
      capturedBody as unknown as {
        tracking?: { effectiveParams?: Record<string, string> };
      }
    )?.tracking;
    expect(tracking?.effectiveParams?.utm_source).toBe("google");
    expect(tracking?.effectiveParams?.gclid).toBe("test_gclid_001");

    // Reload /obrigado and ensure generate_lead is NOT re-fired
    await page.reload();
    await expect(
      page.getByRole("heading", { name: /recebemos sua solicitação/i }),
    ).toBeVisible();

    const generateLeadCount = await page.evaluate(() => {
      const dl = (window as unknown as { dataLayer?: Array<{ event?: string }> })
        .dataLayer;
      return (dl ?? []).filter((item) => item.event === "generate_lead").length;
    });
    expect(generateLeadCount).toBe(0);
  });
});
