import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, Info, ShieldCheck } from "lucide-react";
import { brandConfig } from "@/config/brand.config";
import { BrandSignature } from "@/components/branding/BrandSignature";

export const metadata: Metadata = {
  title: `Privacidade e Tratamento de Dados | ${brandConfig.brandName}`,
};

export default function PrivacyPage() {
  return (
    <div className="min-h-screen bg-[#111111] px-4 py-10 text-white sm:px-6 lg:py-14">
      <div className="mx-auto max-w-3xl space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <BrandSignature variant="dark" />
          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-lg border border-[#292929] bg-[#181818] px-4 py-2 text-xs font-semibold text-white transition hover:border-[#A3A3A3]"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Voltar ao formulário</span>
          </Link>
        </div>

        <article className="rounded-2xl border border-[#292929] bg-white p-6 text-[#111111] shadow-xl sm:p-10">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#525252]">
            <ShieldCheck className="h-4 w-4 text-[#111111]" aria-hidden="true" />
            <span>Privacidade e Proteção de Dados</span>
          </div>

          <h1 className="mt-2 font-heading text-2xl font-extrabold text-[#111111] sm:text-3xl">
            Aviso de Privacidade — {brandConfig.displayName}
          </h1>

          <div className="mt-5 flex items-start gap-3 rounded-xl border border-amber-300 bg-amber-50 p-4 text-xs leading-relaxed text-amber-950">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" aria-hidden="true" />
            <p>
              <strong>Aviso de configuração:</strong> Este texto é um modelo
              operacional informativo do formulário de qualificação. Antes da
              publicação definitiva em produção, a empresa deve revisar e
              aprovar o documento jurídico oficial ou apontar{" "}
              <code className="rounded bg-amber-100 px-1 py-0.5 font-mono">
                NEXT_PUBLIC_PRIVACY_POLICY_URL
              </code>{" "}
              para a página institucional oficial.
            </p>
          </div>

          <div className="mt-6 space-y-5 text-sm leading-relaxed text-[#292929]">
            <section className="space-y-2">
              <h2 className="font-heading text-base font-bold text-[#111111]">
                1. Finalidade do uso dos dados
              </h2>
              <p>
                As informações preenchidas neste formulário (como nome, empresa,
                WhatsApp, e-mail e detalhes técnicos do projeto) são coletadas
                exclusivamente para análise comercial, atendimento e elaboração
                de proposta personalizada pela equipe da{" "}
                <strong>{brandConfig.displayName}</strong>, mediante sua
                autorização explícita na etapa final.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="font-heading text-base font-bold text-[#111111]">
                2. Armazenamento e integração com CRM
              </h2>
              <p>
                Os dados enviados são transmitidos por conexão criptografada
                (HTTPS) ao ambiente oficial de CRM da empresa (Kommo CRM) para
                acompanhamento da solicitação. Os dados pessoais digitados não
                são gravados permanentemente no armazenamento local do navegador.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="font-heading text-base font-bold text-[#111111]">
                3. Cookies, métricas e preferência de publicidade
              </h2>
              <p>
                A autorização para contato comercial é independente das
                preferências de cookies analíticos e publicitários. Você pode
                recusar cookies opcionais no gerenciador de preferências e,
                ainda assim, enviar sua solicitação de proposta normalmente.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="font-heading text-base font-bold text-[#111111]">
                4. Versão do termo de autorização
              </h2>
              <p className="text-xs text-[#525252]">
                Versão ativa do termo de autorização de contato:{" "}
                <code className="rounded bg-[#F5F5F5] px-1.5 py-0.5 font-mono text-[#111111]">
                  {brandConfig.authorizationTermVersion}
                </code>
              </p>
            </section>
          </div>
        </article>
      </div>
    </div>
  );
}
