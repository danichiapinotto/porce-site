# Checklist de troca do www.porce.com.br

Mesmo plano da seção 6 do `Briefing TI Porce.md`.

1. [ ] Fase 1 aprovada no Cloudflare (`porce-staging`).
2. [ ] A TI cria a estrutura na AWS (ver `README.md`) e publica em `novo.porce.com.br`.
3. [ ] Testes na prévia (`novo.porce.com.br`):
   - [ ] **Formulários:** contato, newsletter e arquitetos. O e-mail chega em `CONTACT_TO`?
   - [ ] **Tags e eventos:** seguir o checklist do `TRACKING.md`, com GA4 DebugView, Meta (Eventos de teste) e Tag Assistant.
   - [ ] **Redirecionamentos:** `/pagina-exemplo/` → `/`, `/ola-mundo/` → `/blog/`, `porce.com.br` → `www`.
   - [ ] **Celular:** a partir de 360 px, com o menu, a ficha que abre de baixo e a barra de compra.
   - [ ] **Velocidade:** Lighthouse no celular acima de 90 nas quatro categorias.
4. [ ] Backup completo do WordPress e cópia em `antigo.porce.com.br`, sem indexação, por 30 a 60 dias.
5. [ ] Exportar os contatos já recebidos pelo FormCraft (WordPress → FormCraft → Entries).
6. [ ] Reduzir o TTL do DNS de `www` e da raiz 48 h antes.
7. [ ] **Troca do DNS** de `www.porce.com.br` (e da raiz) para o CloudFront, em horário de pouco acesso.
8. [ ] Logo depois:
   - [ ] verificar a home, as páginas de linha e de produto, o formulário e as URLs antigas;
   - [ ] enviar `https://www.porce.com.br/sitemap-index.xml` ao Search Console.
9. [ ] Por 2 semanas: acompanhar os 404 (Search Console e logs do CloudFront) e somar ao `redirects.csv` o que faltar.

**Plano de volta:** se houver problema crítico, o DNS volta para o servidor atual (157.151.252.151), que continua intacto até o fim do período de reserva.
