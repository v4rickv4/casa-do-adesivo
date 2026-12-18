# Casa do Adesivo / Em Foco — Formulário Inteligente de Qualificação

Aplicação web profissional em **Next.js (App Router)**, **React**, **TypeScript**, **Tailwind CSS**, **React Hook Form**, **Zod** e **Framer Motion** para captação, qualificação comercial em 5 etapas, rastreamento de mídia (UTMs/GCLID/FBCLID), Google Tag Manager (Consent Mode v2) e integração direta com o **Kommo CRM API v4**.

## Stack Tecnológica

- **Framework:** Next.js 16 (App Router + Route Handlers)
- **UI & Animações:** React 19, Tailwind CSS v4, Lucide Icons, Framer Motion
- **Formulário & Validação:** React Hook Form + Zod (frontend e backend)
- **CRM:** Kommo API v4 (contatos nativos `PHONE`/`EMAIL`, empresas, leads, descoberta automática de `tracking_data` e nota estruturada `common`)
- **Analytics & Mídia:** Google Tag Manager (`window.dataLayer`) + Google Consent Mode v2
- **Qualidade & Testes:** ESLint, TypeScript, Vitest + Testing Library, Playwright

## Execução Local

```bash
cp .env.example .env.local
npm install
npm run dev
```

Abra `http://localhost:3000`. Quando `KOMMO_SUBDOMAIN` e `KOMMO_ACCESS_TOKEN` não estiverem configurados em `APP_ENV=development`, o envio executa em **modo simulado de desenvolvimento** sem criar leads reais.

## Scripts Principais

```bash
npm run dev             # Servidor de desenvolvimento
npm run build           # Build de produção Next.js
npm run start           # Servidor de produção
npm run typecheck       # Verificação de tipos TypeScript
npm run lint            # ESLint
npm test                # Testes unitários e de integração (Vitest)
npm run test:e2e        # Testes end-to-end desktop e mobile (Playwright)
npm run kommo:check     # Valida autenticação e conexão com a conta Kommo
npm run kommo:discover  # Lista funis, etapas, usuários e campos nativos tracking_data
npm run kommo:validate  # Valida funil/etapa e detecta campos obrigatórios impeditivos no CRM
```

## Documentação

- [Arquitetura e recuperação de falhas parciais](docs/architecture.md)
- [Integração Kommo API v4](docs/kommo-integration.md)
- [Estrutura de dados e nota no CRM](docs/field-mapping.md)
- [Rastreamento, UTMs e Google Tag Manager](docs/tracking.md)
- [Privacidade e segurança](docs/privacy.md)
- [Passo a passo de deploy e homologação](docs/deployment.md)
