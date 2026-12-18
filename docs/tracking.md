# Rastreamento, UTMs, Atribuição e Google Tag Manager

## 1. Modelos de Parâmetros para Campanhas

### Google Ads
Manter a **codificação automática (auto-tagging / GCLID)** ativada na conta.

Configurar o sufixo da URL final nas campanhas com parâmetros ValueTrack compatíveis:

```text
utm_source=google&utm_medium=cpc&utm_campaign={campaignid}&utm_id={campaignid}&utm_content={creative}&utm_term={keyword}&campaign_id={campaignid}&adgroup_id={adgroupid}&ad_id={creative}&device={device}&network={network}&matchtype={matchtype}
```

- Nunca adicionar manualmente um `gclid` fictício na URL.
- Quando necessário identificar o nome legível da campanha, utilizar parâmetros personalizados do Google Ads ou consulta de relatórios pelo `{campaignid}`.

### Meta Ads (Facebook & Instagram)
Configurar os parâmetros de URL nos anúncios do Gerenciador de Anúncios com:

```text
utm_source={{site_source_name}}&utm_medium=paid_social&utm_campaign={{campaign.name}}&utm_id={{campaign.id}}&utm_content={{ad.name}}&utm_term={{adset.name}}&campaign_id={{campaign.id}}&adset_id={{adset.id}}&ad_id={{ad.id}}&placement={{placement}}&site_source_name={{site_source_name}}
```

- Os valores originais (`fb`, `ig`) são preservados integralmente nos campos brutos e normalizados apenas em `normalizedSource` (`facebook`, `instagram`) para leitura interna.

## 2. Regras de Atribuição (`lib/tracking/attribution.ts`)

- **Janela padrão:** 30 dias (`NEXT_PUBLIC_ATTRIBUTION_WINDOW_DAYS`).
- **Allowlist estrita:** Apenas parâmetros previstos em `TRACKING_PARAM_ALLOWLIST` são capturados da URL.
- **First Touch & Last Non-Direct Touch:**
  - `firstTouch` é preservado enquanto válido dentro da janela.
  - Visitas diretas subsequentes **não** sobrescrevem `lastNonDirectTouch`.
  - Recarregar a mesma página mantém os parâmetros originais.
- **Classificação de Origem:**
  - `GCLID` / `GBRAID` / `WBRAID` / `DCLID` ou Google pago -> **Google Ads**.
  - `Meta Ads` exige sinais explícitos de mídia paga (`utm_medium=paid_social`/`cpc` ou identificadores de conjunto/anúncio).
  - **Regra anti-falso-positivo:** Uma visita vinda do Instagram ou Facebook apenas com `fbclid`, sem indicadores de mídia paga, é classificada como **Instagram Orgânico** ou **Facebook Orgânico** (e não Meta Ads).
- **Persistência condicional ao consentimento:** Enquanto o visitante não autoriza cookies de métricas/publicidade, a atribuição permanece apenas na sessão (`sessionStorage`) sem gravar dados pessoais em `localStorage`.

## 3. Google Tag Manager e Eventos (`dataLayer`)

Variável de ambiente: `NEXT_PUBLIC_GTM_ID`. Caso esteja vazia, o site funciona normalmente sem carregar o GTM.

### Eventos disparados (sem PII)
- `form_view`
- `form_start`
- `form_step_view`
- `form_step_complete`
- `form_validation_error`
- `form_submit_attempt`
- `form_submit_error`
- `generate_lead` (disparado **somente** após confirmação real da API `/api/leads` e protegido contra disparo duplicado por `submissionId`)
- `thank_you_view` (disparado uma única vez por `submissionId`)
- `whatsapp_click`

Todos os eventos incluem `form_id`, `form_name`, `form_version`, `total_steps`, `event_id` e, quando aplicável, `step_number` e `step_name`. Nenhum dado pessoal (nome, telefone, e-mail, respostas) é enviado ao `dataLayer`.

### Configuração recomendada no GTM

1. **Google Consent Mode v2:**
   - Habilitar a Visão Geral do Consentimento no contêiner GTM.
   - A aplicação já envia `consent default` e `consent update` para `analytics_storage`, `ad_storage`, `ad_user_data` e `ad_personalization`.
2. **Conversion Linker (Google Ads):**
   - Criar tag **Vinculador de conversões (Conversion Linker)** em *All Pages*.
3. **Google Analytics 4 (GA4):**
   - Tag do Google (Configuração GA4) em *Initialization - All Pages*.
   - Tag **Evento GA4** com nome `generate_lead`, acionada pelo gatilho Evento Personalizado `generate_lead` (passando `event_id` e `acquisition_channel`).
4. **Google Ads:**
   - Tag **Acompanhamento de conversões do Google Ads** acionada pelo evento personalizado `generate_lead`.
   - **Atenção para não duplicar conversões:** Se utilizar a tag direta do Google Ads no GTM, **não** marque a mesma conversão importada do GA4 como conversão primária simultaneamente no Google Ads (ou use apenas uma como primária).
5. **Meta Pixel:**
   - Base Code via GTM (ou template oficial) + evento `Lead` acionado pelo evento personalizado `generate_lead`, passando `eventID: {{dlv - event_id}}` para futura deduplicação caso a Conversions API seja habilitada em fases posteriores.
