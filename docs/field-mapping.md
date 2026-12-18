# Estrutura de Dados e Nota no Kommo CRM

Nesta arquitetura, **não são criados campos personalizados para perguntas comerciais** no Kommo. A integração utiliza entidades nativas, o campo existente `Origem` (`498284`), os 16 campos reais `tracking_data` e uma nota comercial simplificada.

## 1. Configuração da Conta Conectada (`emfocoprint` — ID `37167059`)

- **Funil (`KOMMO_PIPELINE_ID`):** `14788887` — *Pré-vendas (SDR)*
- **Etapa (`KOMMO_STATUS_ID`):** `114280515` — *Novo lead*
- **Responsável (`KOMMO_RESPONSIBLE_USER_ID`):** `16137155` — *SDR - Kezia*
- **Tags base aplicadas:** `Casa do Adesivo` e `Formulário de Qualificação` (mais tag condicional de canal/urgência quando aplicável)

## 2. Dados em Entidades Nativas

| Entidade | Campo / Código | Origem / Regra |
|---|---|---|
| Contato | `name` | Nome completo informado |
| Contato | `PHONE` (`495670`) | WhatsApp normalizado em E.164 (`+55...`) |
| Contato | `EMAIL` (`495672`) | E-mail normalizado em minúsculas (quando preenchido) |
| Contato | `POSITION` (`495668`) | Cargo / Função (quando preenchido) |
| Empresa | `name` | Nome da empresa (somente quando informada; PF não cria empresa) |
| Lead | `name` | `Nome do cliente \| Serviço solicitado` |
| Lead | `pipeline_id` / `status_id` | `14788887` / `114280515` |
| Lead | `responsible_user_id` | `16137155` |

> Regra de reaproveitamento seguro de contato (`lib/kommo/contacts.ts`): a busca prioriza correspondência exata pelo WhatsApp normalizado (`PHONE`). Um contato encontrado apenas pelo e-mail **nunca** é reaproveitado se já possuir outro número de telefone diferente cadastrado, evitando exibir ou acionar um WhatsApp incorreto no bate-papo do CRM e sem sobrescrever contatos existentes.

## 3. Campo Personalizado Existente `Origem` (`field_id: 498284`, `select`)

Validado via `GET /api/v4/leads/custom_fields/498284`. Nunca confundir com `source_id` nativo.

| Origem | `enum_id` | Regra de Classificação |
|---|---|---|
| `Google Ads` | `368702` | **Prioridade 1:** UTMs de mídia paga Google ou `gclid`/`gbraid`/`wbraid`/`dclid` |
| `Meta Ads` | `368704` | **Prioridade 1:** UTMs de mídia paga Meta ou parâmetros confiáveis de anúncio (nunca apenas `fbclid`) |
| `Prospecção` | `368710` | **Prioridade 1:** Prospecção explícita em UTMs (`prospeccao`/`outbound`/`sdr`) |
| `Indicação` | `368706` | **Prioridade 2:** Resposta `"Indicação"` em *Como conheceu a Em Foco?* |
| `Orgânico` | `368708` | **Prioridade 2:** Respostas `"Instagram"`, `"Google"` ou `"Vi um veículo envelopado por vocês"` (ou canal orgânico técnico sem resposta `"Outro"`) |
| `Carteira` | `499138` | **Prioridade 2:** Resposta `"Já sou cliente"` |

Respostas `"Outro"` ou origens desconhecidas sem evidência suficiente não recebem classificação automática.

## 4. Campos Reais de Rastreamento (`tracking_data`)

Somente os parâmetros efetivamente capturados são enviados; campos `META_*` só são preenchidos em contexto Meta.

| Código no Kommo | ID Real | Origem Capturada |
|---|---|---|
| `UTM_SOURCE` | `495684` | `utm_source` |
| `UTM_MEDIUM` | `495680` | `utm_medium` |
| `UTM_CAMPAIGN` | `495682` | `utm_campaign` |
| `UTM_CONTENT` | `495678` | `utm_content` |
| `UTM_TERM` | `495686` | `utm_term` |
| `UTM_REFERRER` | `495688` | `utm_referrer` |
| `REFERRER` | `495690` | `document.referrer` da entrada |
| `GCLIENTID` | `495692` | `gclientid` |
| `GCLID` | `495694` | `gclid` |
| `FBCLID` | `495696` | `fbclid` |
| `META_AD_ID` | `798348` | `ad_id` (contexto Meta) |
| `META_ADSET_ID` | `798350` | `adset_id` (contexto Meta) |
| `META_CAMPAIGN_ID` | `798352` | `campaign_id` (contexto Meta) |
| `META_CREATIVE_ID` | `798354` | `creative_id` (contexto Meta) |
| `META_SOURCE` | `798356` | `site_source_name` / `utm_source` (contexto Meta) |
| `META_REF` | `798358` | `meta_ref` (contexto Meta) |

## 5. Nota Comercial Simplificada (`POST /api/v4/leads/notes`)

Enviada com `note_type: "common"` e `entity_id: <leadId>`, contendo exclusivamente:

1. `NOVA QUALIFICAÇÃO — CASA DO ADESIVO`
2. `PERFIL DO CLIENTE` (Segmento da empresa)
3. `NECESSIDADE` (serviços, objetivo, veículo/superfície, quantidade, arte, descrição se preenchida, importância)
4. `INVESTIMENTO` (orçamento definido, faixa prevista, forma de pagamento)
5. `DECISÃO` (papel na compra, aprovadores, contato do aprovador se informado, processo formal)
6. `PRAZO` (prazo desejado, data limite se informada, motivação se informada, disponibilidade)
7. `RODAPÉ` (`Autorização de contato: Confirmada`, versão do termo, data e horário em `pt-BR` / `America/Fortaleza`)
