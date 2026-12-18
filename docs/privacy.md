# Privacidade, Segurança e Conformidade

## Controles Implementados

1. **Validação Dual (Frontend + Backend):** Todos os dados e regras condicionais são validados no cliente (para feedback imediato) e revalidados integralmente no Route Handler `POST /api/leads` com Zod.
2. **Sanitização e Limite de Tamanho:** Strings passam por sanitização de caracteres de controle e tags HTML, com limites máximos de tamanho e checagem de `Content-Length` (64 KB).
3. **Allowlist de Parâmetros:** Somente parâmetros de mídia presentes em `TRACKING_PARAM_ALLOWLIST` são lidos da URL.
4. **Proteção Anti-Bot e Origem:**
   - Campo honeypot (`websiteUrl`) oculto e ignorado por leitores de tela.
   - Validação de `Origin` / `Referer` em produção (`isAllowedRequestOrigin`).
   - Suporte opcional ao **Cloudflare Turnstile** via `TURNSTILE_SECRET_KEY` e `NEXT_PUBLIC_TURNSTILE_SITE_KEY`.
5. **Rate Limiting:** Limitador por janela deslizante por hash SHA-256 de IP (`lib/security/rate-limit.ts`).
6. **Cabeçalhos de Segurança (`next.config.ts`):**
   - `X-Frame-Options: DENY`
   - `X-Content-Type-Options: nosniff`
   - `Referrer-Policy: strict-origin-when-cross-origin`
   - `Permissions-Policy: camera=(), microphone=(), geolocation=()`
   - `Strict-Transport-Security: max-age=63072000; includeSubDomains; preload`
7. **Logs sem Dados Pessoais:** `lib/security/logger.ts` mascara chaves sensíveis (`fullName`, `whatsapp`, `email`, `approverContact`, `token`, etc.).
8. **Armazenamento no Navegador:**
   - Respostas do formulário permanecem apenas em memória durante a navegação entre etapas; não são salvas em `localStorage`.
   - Atribuição de campanha só é gravada em `localStorage` quando compatível com o consentimento do visitante.
9. **Separação de Consentimentos:**
   - A autorização de contato comercial (Etapa 5) é independente do banner de cookies e Google Consent Mode v2.
   - O visitante consegue enviar sua solicitação normalmente mesmo recusando cookies opcionais/publicitários.
10. **Política de Privacidade Configurável:**
    - A rota `/privacidade` apresenta um aviso operacional informativo marcado como modelo sujeito à aprovação oficial da empresa, podendo ser substituída por URL externa via `NEXT_PUBLIC_PRIVACY_POLICY_URL`.
