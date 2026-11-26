#!/usr/bin/env bash
# Publica o site Porcê na AWS (fase 2).
# Uso: BUCKET=porce-site-prod DISTRIBUICAO=E123ABC ./infra/aws/publicar.sh
set -euo pipefail
: "${BUCKET:?Defina BUCKET}"
: "${DISTRIBUICAO:?Defina DISTRIBUICAO (ID do CloudFront)}"

npm run build:production

# 1. Arquivos com hash e imagens: cache de 1 ano
aws s3 sync dist/client/ "s3://$BUCKET" --delete \
  --exclude "*" --include "_astro/*" --include "img/*" --include "fonts/*" \
  --cache-control "public, max-age=31536000, immutable"

# 2. Todo o resto (HTML, robots, sitemap): cache curto
aws s3 sync dist/client/ "s3://$BUCKET" --delete \
  --exclude "_astro/*" --exclude "img/*" --exclude "fonts/*" --exclude "_redirects" --exclude "_headers" \
  --cache-control "public, max-age=300, must-revalidate"

aws cloudfront create-invalidation --distribution-id "$DISTRIBUICAO" --paths "/*"
echo "Publicado em s3://$BUCKET e invalidação criada no CloudFront $DISTRIBUICAO."
