# Arquitetura do Sistema — Casa do Adesivo / Em Foco

## Visão Geral

Esta aplicação web é dedicada exclusivamente à **captação, qualificação comercial, rastreamento de mídia e integração com o Kommo CRM v4**. Não implementa um CRM próprio, painel administrativo, autenticação de usuários ou banco de dados externo.

## Separação de Responsabilidades

1. **Camada de Configuração (`config/`)**
   - `config/brand.config.ts`: Identidade visual, cores, tipografia, textos institucionais, versão do formulário, versão do termo de autorização e templates de WhatsApp.
   - `config/form.config.ts`: Etapas, perguntas, opções, regras condicionais.
   - `config/kommo-fields.config.ts`: IDs reais de `Origem` (`498284`) e dos 16 campos `tracking_data`, tags recomendadas e suporte opcional a `KOMMO_SUBMISSION_FIELD_ID`.
   - `config/tracking.config.ts`: Janela de atribuição, allowlist de parâmetros de URL e chaves de armazenamento.

2. **Camada de Interface (`app/` e `components/`)**
   - Split screen no desktop e layout vertical no mobile; respostas mantidas apenas em memória durante a navegação.

3. **Camada de Rastreamento (`lib/tracking/`)**
   - Captura allowlisted de UTMs, `gclid`/`gbraid`/`wbraid`/`dclid` e `fbclid`/parâmetros Meta.
   - Dispara `generate_lead` no GTM (`window.dataLayer`) **somente** após confirmação do lead e registro da nota.

4. **Camada Backend (`app/api/` e `lib/kommo/`)**
   - Route Handlers (`/api/leads` e `/api/health`) com autenticação exclusiva no servidor.
   - **Nota simplificada:** Contém apenas a qualificação comercial (`PERFIL DO CLIENTE`, `NECESSIDADE`, `INVESTIMENTO`, `DECISÃO`, `PRAZO` e `RODAPÉ` em `America/Fortaleza`), sem duplicar dados de contato, UTMs ou IDs técnicos.

## Prevenção de Duplicidade, Falhas Parciais e Limitações sem Banco Externo

Nesta v1, **não é utilizado banco de dados externo** (sem Supabase, Firebase, Redis, Google Sheets ou n8n).

- **Falha parcial na nota (`POST /api/v4/leads/notes`):** Caso o lead já tenha sido criado e o envio da nota falhe, o backend armazena o estado em memória da instância (`submissionMemory`) e devolve ao cliente um `recoveryToken` cifrado (AES-256-GCM derivado de `RECOVERY_TOKEN_SECRET` ou `KOMMO_ACCESS_TOKEN`, estável entre instâncias serverless da Vercel e nunca exposto no frontend). No reenvio com o mesmo `submission_id`, o backend recupera o `leadId` existente e executa **apenas a criação da nota**, sem duplicar o lead.
- **Limitação documentada com nota simplificada:** Como o `submission_id` não é exibido no texto da nota comercial, a detecção de duplicidade entre instâncias serverless frias (*cold start*) sem `recoveryToken` depende da configuração de um campo técnico existente no lead via `KOMMO_SUBMISSION_FIELD_ID`. Caso esse campo não seja habilitado e não exista banco persistente, requisições simultâneas ou reenvios após reinicialização completa da instância sem `recoveryToken` não possuem verificação *exactly-once* no CRM.

### Solução Proposta (sem alterar campos comerciais agora)
1. **Sem banco externo:** Utilizar um único campo técnico existente no lead configurado em `KOMMO_SUBMISSION_FIELD_ID` (se autorizado no CRM) para consulta direta via `findLeadBySubmissionId`.
2. **Com estado externo leve (fase futura opcional):** Adicionar Upstash Redis exclusivamente para lock atômico por `submission_id` e rate limit distribuído entre instâncias.
