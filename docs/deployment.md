# Guia de Deploy e Homologação — Casa do Adesivo

Este guia descreve os passos para configurar, validar e publicar a aplicação em produção com GitHub, Vercel e Kommo CRM.

---

## 1. Executar o projeto localmente

```bash
cp .env.example .env.local
npm install
npm run dev
```

Acesse `http://localhost:3000`. Sem credenciais do Kommo em `APP_ENV=development`, o envio opera em modo simulado sem criar leads reais.

## 2. Criar o repositório no GitHub e enviar o código

Crie o repositório `casa-do-adesivo-qualificacao` e envie os arquivos (verificando antes com `git status` que nenhum `.env` local está incluído):

```bash
git add .
git commit -m "feat: Casa do Adesivo qualification form with Kommo CRM v4"
git branch -M main
git remote add origin https://github.com/<sua-org>/casa-do-adesivo-qualificacao.git
git push -u origin main
```

## 3. Importar na Vercel e configurar variáveis de ambiente

Configure em **Project Settings > Environment Variables**:

| Variável | Obrigatória em Produção | Descrição |
|---|---|---|
| `APP_ENV` | Sim | `production` |
| `APP_URL` | Sim | URL oficial (ex.: `https://orcamento.casadoadesivo.com.br`) |
| `APP_NAME` | Sim | `Casa do Adesivo` |
| `KOMMO_SUBDOMAIN` | Sim | Subdomínio da conta Kommo (sem `.kommo.com`) |
| `KOMMO_ACCESS_TOKEN` | Sim | Long-lived token gerado no Kommo |
| `KOMMO_PIPELINE_ID` | Sim | ID numérico do funil de entrada |
| `KOMMO_STATUS_ID` | Sim | ID numérico da etapa inicial |
| `KOMMO_RESPONSIBLE_USER_ID` | Opcional | ID do usuário responsável padrão |
| `KOMMO_SUBMISSION_FIELD_ID` | Opcional | ID de um único campo técnico existente para `submission_id` |
| `NEXT_PUBLIC_GTM_ID` | Opcional | ID do contêiner GTM (`GTM-XXXXXXX`) |
| `NEXT_PUBLIC_WHATSAPP_NUMBER` | Opcional | Número oficial com DDI+DDD (`5511999999999`) |
| `NEXT_PUBLIC_PRIVACY_POLICY_URL` | Opcional | `/privacidade` ou URL institucional oficial |
| `NEXT_PUBLIC_ATTRIBUTION_WINDOW_DAYS` | Opcional | `30` |
| `TURNSTILE_SECRET_KEY` | Opcional | Chave secreta Cloudflare Turnstile |
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY` | Opcional | Site key Cloudflare Turnstile |

## 4. Conectar e validar a conta real do Kommo

1. Adicione `KOMMO_SUBDOMAIN` e `KOMMO_ACCESS_TOKEN` em `.env.local`.
2. Valide autenticação e conexão:
   ```bash
   npm run kommo:check
   ```
3. Descubra funis, etapas, usuários e campos nativos de rastreamento (`tracking_data`):
   ```bash
   npm run kommo:discover
   ```
4. Preencha `KOMMO_PIPELINE_ID`, `KOMMO_STATUS_ID` (e opcionalmente `KOMMO_RESPONSIBLE_USER_ID`) e valide se existem campos obrigatórios no CRM que possam impedir a criação de leads:
   ```bash
   npm run kommo:validate
   ```

> Não é necessário cadastrar manualmente as perguntas comerciais como campos personalizados no Kommo; toda a qualificação vai organizada na nota do lead e as UTMs são descobertas automaticamente via `GET /api/v4/leads/custom_fields`.

## 5. Domínio personalizado, GTM e anúncios

1. Configure o domínio personalizado na Vercel com HTTPS ativo e atualize `APP_URL`.
2. Defina `NEXT_PUBLIC_GTM_ID` e configure GA4, Google Ads, Conversion Linker, Meta Pixel e Consent Mode v2 conforme [docs/tracking.md](tracking.md).
3. Aplique os parâmetros de URL de Google Ads e Meta Ads documentados em [docs/tracking.md](tracking.md).

## 6. Checklist de homologação em produção

- [ ] `GET /api/health` retorna `kommoReady: true`.
- [ ] `npm run kommo:validate` encerra sem erros nem campos obrigatórios impeditivos.
- [ ] Envio real cria/reutiliza contato com `PHONE` (E.164 `+55...`) e `EMAIL`.
- [ ] Empresa é vinculada quando informada e omitida quando Pessoa Física.
- [ ] Lead é criado no funil e etapa corretos com título `Nome | Serviço`.
- [ ] UTMs e `gclid` são preenchidos nos campos `tracking_data` descobertos automaticamente.
- [ ] Nota estruturada `NOVA QUALIFICAÇÃO — CASA DO ADESIVO` aparece completa no histórico do lead com todos os 8 blocos.
- [ ] `generate_lead` no GTM dispara apenas após confirmação do lead e da nota, sem disparo duplicado ao recarregar `/obrigado`.
