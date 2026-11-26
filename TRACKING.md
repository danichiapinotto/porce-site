# Rastreamento do site Porcê

O site segue o padrão das landing pages da Gallant (resfriamento e congelamento), com três diferenças pedidas pela Porcê:
- tem **aviso de cookies com Consent Mode v2**;
- tem **GA4**;
- usa os nomes de evento padrão do GA4.

A API de Conversões roda numa **cópia do sistema de rastreamento da Gallant**, exclusiva da Porcê. É o projeto `traqueamento-api-porce` no Cloudflare, com banco e painel próprios.

```
navegador (www.porce.com.br)
  ├─ gtag.js ── GA4 (estatísticas) e Google Ads (publicidade)       ← só depois do aceite
  ├─ Meta Pixel (fbevents.js)                                       ← só depois do aceite de publicidade
  └─ POST /api/eventos  (mesmo domínio, mesmo event_id do Pixel)    ← só com aceite de publicidade
        └─ host do site repassa → traqueamento-api-porce /tracker
              ├─ Meta CAPI (e-mail, telefone e nome em SHA-256, fbp, fbc, IP, user agent)
              ├─ Google Ads uploadClickConversions (opcional, ver abaixo)
              └─ D1: sessions + event_log → painel /dash (com senha)
```

- **Quem repassa `/api/eventos`:**
  - fase 1: o Worker `porce-staging`, em `functions/core/eventos.ts`;
  - fase 2: a Lambda, ou uma regra no CloudFront.
- **Cookies primários:** `_fbp`, `_fbc`, `_krob_sid` e `_krob_eid` voltam como cookies do domínio da Porcê.

## Variáveis

Site, no build (`.env`):

| Variável | Uso |
|---|---|
| `PUBLIC_GA4_ID` | GA4. Vazio = não carrega |
| `PUBLIC_META_PIXEL_ID` | Pixel. Vazio = não carrega |
| `PUBLIC_GADS_ID` | Google Ads (`AW-…`) |
| `PUBLIC_GADS_LABEL_COMPRAR` / `_LEAD` / `_NEWSLETTER` | Rótulos das conversões |
| `PUBLIC_GADS_ENHANCED` | `true` = conversões avançadas pela tag (`user_data`) |
| `PUBLIC_SITE_ENV` | `staging` ou `production` |

Host do site (Worker ou Lambda): `EVENTOS_ORIGEM` (URL do `traqueamento-api-porce`) e `EVENTOS_PROXY_KEY` (a mesma chave configurada lá como `PROXY_KEY`).

`traqueamento-api-porce`, no painel do Cloudflare:

| Variável | Uso |
|---|---|
| `META_PIXEL_ID`, `META_ACCESS_TOKEN` | API de Conversões. É o `META_CAPI_TOKEN` do briefing |
| `META_TEST_EVENT_CODE` | Opcional. Manda tudo para "Eventos de teste" |
| `PROXY_KEY` | Aceita o IP real repassado pelo host do site |
| `ALLOWED_ORIGINS` | Ex.: `https://www.porce.com.br` |
| `DASH_USER`, `DASH_PASS` | Senha do painel `/dash`. Sem elas, o painel fica fechado |
| `GOOGLE_ADS_*`, `GOOGLE_ADS_SERVER_UPLOAD`, `GOOGLE_ADS_CONVERSION_LEAD/NEWSLETTER/COMPRAR` | Envio de conversões pelo servidor (opcional) |
| `GA4_MP_ENABLED` | Deixe desligado. O GA4 já vai pelo navegador e ligar duplicaria os eventos |

## Consentimento (LGPD)

- **Padrão:** `gtag('consent','default', …)` com `ad_storage`, `ad_user_data`, `ad_personalization` e `analytics_storage` em `denied`. Fica num script inline no `<head>` (`src/components/Rastreamento.astro`).
- **Aviso de cookies:**
  - botões Aceitar, Rejeitar e Personalizar (necessários, estatísticas, publicidade);
  - a escolha fica no cookie `porce_consent` por 12 meses;
  - "Gerenciar cookies", no rodapé e na Política, reabre o aviso.
- **Antes do aceite:**
  - nenhum script de terceiros carrega;
  - `page_view`, `view_item_list` e `view_item` ficam na fila e são enviados se o visitante aceitar na mesma página.
- **Estatísticas:** carrega `gtag.js` e configura o GA4.
- **Publicidade:**
  - configura o Google Ads e carrega o Meta Pixel;
  - libera o `/api/eventos`;
  - grava a origem em cookie por 90 dias.
- **Sem publicidade:** o servidor também recusa enviar. Ele confere `consent.publicidade` no corpo do evento.

## Captura de origem

Fica em `src/scripts/origem.ts`.

- **Na chegada:** `utm_*`, `gclid`, `gbraid`, `wbraid`, `fbclid` e `ttclid`, mais a página de entrada e o referrer, como **primeiro e último toque**.
- **Antes do aceite de publicidade:** fica só na sessão (`sessionStorage`).
- **Depois do aceite:** vai para o cookie primário `porce_origem` (90 dias). O `_fbc` é gerado a partir do `fbclid` (`fb.2.<ms>.<fbclid>` em `.com.br`, como no sistema da Gallant).
- **Para onde vai:** segue com todo evento enviado ao servidor e com os leads (`/api/contato`, no corpo do e-mail).
- **Links externos:**
  - sempre levam `utm_source=porce&utm_medium=site&utm_campaign=<pagina>&utm_content=<slug-produto>`;
  - se o visitante chegou por mídia paga, o clique acrescenta `utm_term=<utm_campaign de origem>`.

## Mapa de eventos

Todo evento vai ao `dataLayer` com `event_id` único e `page_type`. Os parâmetros de item seguem o GA4: `item_id` (código Webcontinental), `item_name`, `item_category` (ambiente), `item_line`, `item_variant`, `price` e `currency=BRL`.

| Ação | dataLayer / GA4 | Meta (Pixel + CAPI, mesmo `event_id`) | Google Ads |
|---|---|---|---|
| Qualquer página | `page_view` (automático no GA4) | `PageView` | |
| Página de linha ou de ambiente | `view_item_list` | `ViewContent` (`content_type=product_group`) | |
| Ficha (página ou painel) | `view_item` | `ViewContent` (`content_type=product`) | |
| "Comprar na Webcontinental" | `clique_comprar` (marcar como **key event** no GA4) | `InitiateCheckout` | conversão Comprar |
| Link de outro marketplace | `clique_marketplace` | `InitiateCheckout` | |
| Formulário de contato enviado | `generate_lead` (`lead_type=contato`) | `Lead` | conversão Lead (avançada) |
| Newsletter (checkbox ou cadastro) | `sign_up` | `CompleteRegistration` | conversão Newsletter |
| Cadastro de arquiteto | `generate_lead` (`lead_type=arquiteto`) | `Lead` | conversão Lead |
| Download de ficha ou CAD | `file_download` | `DownloadFicha` (personalizado) | |
| Clique em e-mail ou telefone | `contact` (`canal`) | `Contact` | |
| Primeiro foco num formulário | `form_start` (como nas LPs da Gallant) | | |
| Clique em banner | `cta_click` (`posicao=banner`) | | |

- **Leads:** `generate_lead` e `sign_up` só disparam **depois que `/api/contato` confirma o envio**, como o Lead das LPs da Gallant.
- **Mesmo `event_id`:** o identificador usado no navegador vai junto para o servidor.

## Modo de teste

- **`?debug_tags=1`:** mostra cada evento no console (`[porce tags]`) e liga o `debug_mode` do GA4. Vale para a sessão; `?debug_tags=0` desliga.
- **`?meta_test=TEST12345`:** os eventos do servidor desta sessão vão para "Eventos de teste" da Meta. É o mesmo formato das LPs da Gallant. Sem isso, vale o `META_TEST_EVENT_CODE` do servidor, se existir.

## Google Ads: conversões avançadas

- **Pela tag (padrão):** com `PUBLIC_GADS_ENHANCED=true`, o site chama `gtag('set','user_data',{email, phone_number})` antes das conversões de Lead e Newsletter.
  - No Google Ads: Metas → Configurações → **Conversões avançadas para leads**, opção **"Tag do Google"**.
- **Pelo servidor (opcional):** `traqueamento-api-porce` envia `uploadClickConversions` com `gclid`, `gbraid` ou `wbraid` e com e-mail e telefone em SHA-256. Usa a mesma integração do `webhook/_core.js` da Gallant.
  - Ligue `GOOGLE_ADS_SERVER_UPLOAD=true` **só** para ações de conversão do tipo *importação*. Se a mesma ação receber pela tag e pelo servidor, a conversão conta em dobro.

## Configurar nas plataformas

**GA4**
1. Crie a propriedade e o fluxo da Web para `www.porce.com.br` e copie o `G-…` para `PUBLIC_GA4_ID`.
2. Em Admin → Eventos, marque `clique_comprar`, `generate_lead` e `sign_up` como **eventos-chave**.
3. Em Admin → Definições personalizadas, crie as dimensões `page_type`, `item_line`, `lead_type`, `canal` e `loja`.
4. Desligue a "medição otimizada" de downloads. O site já envia `file_download` com os parâmetros certos.

**Meta**
1. Pixel: copie o ID para `PUBLIC_META_PIXEL_ID` e para `META_PIXEL_ID` no `traqueamento-api-porce`.
2. API de Conversões: gere o token em Gerenciador de Eventos → Configurações → "Gerar token de acesso" e grave em `META_ACCESS_TOKEN`.
3. Verificação de domínio: grave a metatag em `PUBLIC_META_DOMAIN_VERIFICATION` ou peça à TI o registro TXT.
4. Crie a conversão personalizada `DownloadFicha`, se for usar em campanhas.

**Google Ads**
1. Crie as três ações de conversão (Comprar, Lead, Newsletter) do tipo **site, configurada manualmente pela tag**.
2. Copie o `AW-…` e os rótulos para as variáveis `PUBLIC_GADS_*`.
3. Ligue as conversões avançadas para leads pela tag do Google.

## Checklist de validação

**GA4 DebugView (Admin → DebugView)**
- [ ] Abra o site com `?debug_tags=1` e aceite os cookies: o dispositivo aparece no DebugView.
- [ ] Na página de linha aparece `view_item_list`, com a lista de `items`.
- [ ] Ao abrir uma ficha aparece `view_item`, com `item_id` igual ao código Webcontinental.
- [ ] "Comprar na Webcontinental" gera `clique_comprar`, que aparece como evento-chave.
- [ ] O contato gera `form_start`, depois `generate_lead` (só após "Mensagem recebida") e, com a newsletter marcada, `sign_up`.
- [ ] Ao rejeitar os cookies, nada aparece.

**Meta Events Manager (Eventos de teste)**
- [ ] Copie o código `TEST…` e abra o site com `?meta_test=TEST…`.
- [ ] `PageView`, `ViewContent`, `InitiateCheckout`, `Lead` e `CompleteRegistration` chegam como **Navegador e Servidor** e aparecem como **desduplicados**.
- [ ] O `Lead` tem correspondência avançada (e-mail e telefone), e a pontuação de qualidade fica acima de 6.
- [ ] O parâmetro `fbc` aparece quando a URL tem `fbclid`.

**Google Tag Assistant (tagassistant.google.com)**
- [ ] Antes do aceite: estado de consentimento todo **denied** e nenhuma tag disparada.
- [ ] Depois de aceitar: GA4 e Google Ads carregados, e a conversão Comprar dispara no clique.
- [ ] Na conversão de Lead: `user_data` presente, ou seja, conversões avançadas ativas.

**Servidor (traqueamento-api-porce)**
- [ ] `/dash` pede usuário e senha.
- [ ] Os eventos aparecem em Leads e em Tracking Health.
- [ ] Sem `consent.publicidade`, o `/tracker` responde `enviado:false`.
