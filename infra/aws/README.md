# Site Porcê na AWS (fase 2): passo a passo para a TI

O site é estático: HTML, CSS, JS e imagens na pasta `dist/client/`, geradas por `npm run build:production`. A parte dinâmica são duas rotas pequenas, `/api/contato` e `/api/eventos`, numa Lambda em Node.js.

```
www.porce.com.br ──► CloudFront ──┬─ /*      → S3 privado (OAC)          cache longo em /_astro/* e /img/*, curto no HTML
                                  │           CloudFront Function: redirecionamentos, www, índice
                                  └─ /api/*  → Lambda (Function URL)      sem cache
                                                ├─ /api/contato → Amazon SES → CONTACT_TO
                                                └─ /api/eventos → traqueamento-api-porce (Cloudflare) → Meta / Google
```

O admin de conteúdo (Keystatic) continua no Worker da Cloudflare. Ao salvar, ele grava no GitHub, e o pipeline abaixo publica na AWS.

## 1. Certificado
Crie no **ACM, em us-east-1**, para `porce.com.br` e `www.porce.com.br`, com validação por DNS. Os registros CNAME vão no Registro.br, onde está o DNS hoje.

## 2. Bucket S3
- **Bucket privado** (Block Public Access ligado), por exemplo `porce-site-prod`.
- **Sem** "static website hosting". O acesso é só pelo CloudFront com **OAC**.

## 3. CloudFront Function
- **Runtime:** `cloudfront-js-2.0`.
- **Código:** [`redirects.js`](redirects.js), gerado a partir de `redirects.csv`. Ele faz:
  - `porce.com.br` → `www.porce.com.br` (301);
  - os 301 do WordPress antigo;
  - `/caminho` → `/caminho/` e `/caminho/` → `/caminho/index.html`.
- **Onde associar:** como *viewer request* no comportamento padrão (`/*`).

## 4. Lambda `/api/*`
- **Pacote:** `npm run build:lambda` gera `dist-lambda/index.mjs`. Suba como zip; o handler é `index.handler`.
- **Configuração:** runtime Node.js 22, 256 MB, timeout de 10 s.
- **Function URL:** auth `NONE`. Para que só o CloudFront a chame, restrinja com OAC para Lambda URL ou com um cabeçalho secreto conferido no CloudFront.
- **Variáveis** (valores no **SSM Parameter Store**, lidos no deploy):

| Variável | Valor |
|---|---|
| `CONTACT_TO` | E-mail que recebe os contatos (definir: hoje `@porce.com.br` não recebe e-mail) |
| `CONTACT_FROM` | Remetente verificado no SES, ex. `site@porce.com.br` |
| `EVENTOS_ORIGEM` | `https://traqueamento-api-porce.pages.dev` (ou o domínio dele) |
| `EVENTOS_PROXY_KEY` | A mesma chave configurada como `PROXY_KEY` no `traqueamento-api-porce` |
| `CONTATO_LIMITE` | Envios por IP a cada 10 min (padrão 5) |

- **Permissão IAM:** `ses:SendEmail` no remetente.

## 5. SES
1. Verifique o domínio `porce.com.br` (identidade de domínio) e publique os 3 CNAMEs de **DKIM** no Registro.br.
2. **SPF:** `v=spf1 include:amazonses.com ~all`. Hoje o domínio não tem SPF nem MX; confira que nenhum outro serviço envia por ele.
3. **DMARC:** `_dmarc.porce.com.br TXT "v=DMARC1; p=none; rua=mailto:<e-mail da TI>"`.
4. Peça a saída do **sandbox** do SES. Contas novas só enviam para endereços verificados.

## 6. CloudFront
- **Origens:**
  - S3 com OAC;
  - a Function URL da Lambda.
- **Comportamentos:**

| Caminho | Origem | Cache | Observação |
|---|---|---|---|
| `/api/*` | Lambda | **CachingDisabled** | Origin request policy **AllViewerExceptHostHeader**, para levar o cookie, o user agent e `CloudFront-Viewer-Address`. Métodos GET, HEAD, OPTIONS, PUT, POST, PATCH, DELETE |
| `/_astro/*`, `/img/*`, `/fonts/*` | S3 | 1 ano | Os arquivos têm nome com hash ou não mudam |
| `/*` (padrão) | S3 | 5 min | CloudFront Function do item 3 |

- **Erro 404:** página `/404.html`, com status 404.
- **Cabeçalhos de segurança** (Response headers policy): HSTS (1 ano), `X-Content-Type-Options: nosniff` e `Referrer-Policy: strict-origin-when-cross-origin`.
- **Nomes alternativos:** `www.porce.com.br` e `porce.com.br`, com o certificado do item 1.

## 7. Publicação
Script: [`publicar.sh`](publicar.sh).

```bash
BUCKET=porce-site-prod DISTRIBUICAO=E123ABC ./infra/aws/publicar.sh
```

O script faz `npm run build:production && aws s3 sync dist/client/ s3://$BUCKET --delete`, ajusta o cache por tipo de arquivo e cria a invalidação do CloudFront.

- **Usuário IAM do pipeline:** precisa de `s3:ListBucket`, `s3:PutObject` e `s3:DeleteObject` no bucket, e de `cloudfront:CreateInvalidation` na distribuição.
- **Build diário:** os preços vêm da API pública da Webcontinental durante o build. Agende uma publicação por dia (EventBridge + CodeBuild, ou o agendador do pipeline da TI). Também publique a cada push na `main`, que é o que o admin grava.

## 8. Template de infraestrutura
O template (CloudFormation ou Terraform) será escrito depois da escolha da TI.

## 9. Troca do domínio
Ver [`checklist-troca.md`](checklist-troca.md).
