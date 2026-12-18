# Integração com Kommo CRM API v4

## Autenticação e Segurança

- Autenticação via **Long-Lived Token** (`KOMMO_ACCESS_TOKEN`) exclusivamente no backend.
- Subdomínio configurado em `KOMMO_SUBDOMAIN`.
- Nenhum campo, funil, etapa ou automação existente no CRM é criado, alterado ou excluído.

## Fluxo da Integração (`lib/kommo/leads.ts`)

1. Validação completa no backend com Zod e normalização do telefone para E.164 (`+55...`).
2. Verificação de recuperação por `submission_id` em memória, `recoveryToken` cifrado (AES-256-GCM) ou `KOMMO_SUBMISSION_FIELD_ID` (quando configurado).
3. Se não houver lead recuperado:
   - Busca segura de contato por WhatsApp E.164 (sem reaproveitar contato encontrado apenas por e-mail quando houver conflito de telefone); cria contato com `name`, `PHONE`, `EMAIL` e `POSITION` (Cargo).
   - Busca/criação de empresa pelo nome apenas quando informada.
   - Classificação do campo `Origem` (`498284`) com prioridade para rastreamento técnico sobre resposta declarada.
   - Preenchimento dos campos nativos `tracking_data` pelos IDs reais configurados/descobertos.
   - Criação do lead via `POST /api/v4/leads` no funil/etapa/responsável configurados com tags `Casa do Adesivo` e `Formulário de Qualificação`.
4. Envio da nota comercial simplificada via `POST /api/v4/leads/notes` (`note_type: "common"`), sem repetir dados de contato, UTMs ou IDs técnicos e formatando a data em `America/Fortaleza`.
5. Se a nota falhar, retorna HTTP `502` com `recoveryToken` para reenvio exclusivo da nota sem duplicar o lead, e sem disparar conversão no GTM.

## Comandos Administrativos

```bash
npm run kommo:check          # Valida autenticação, conexão com a conta e variáveis de ambiente
npm run kommo:discover       # Lista funis, etapas, usuários, tracking_data e campos obrigatórios
npm run kommo:validate       # Valida funil, etapa, responsável, 16 campos tracking_data e Origem (498284)
npm run kommo:homologate:dry # Prévia dry-run do payload de homologação sem criar lead no CRM
```
