/**
 * Comportamento da ficha (galeria). Usado na página do produto e no painel sobre a linha.
 * Desktop: miniaturas trocam a foto. Celular: fotos em carrossel arrastável, com pontos.
 */
export function iniciarFicha(raiz: HTMLElement) {
  const vista = raiz.querySelector<HTMLElement>('[data-vista]');
  const slides = [...raiz.querySelectorAll<HTMLElement>('[data-slide]')];
  const minis = [...raiz.querySelectorAll<HTMLButtonElement>('[data-mini]')];
  if (!vista || slides.length < 2) return;
  const celular = () => matchMedia('(max-width: 759px)').matches;

  const marcar = (k: number) => {
    slides.forEach((s, j) => s.classList.toggle('ativo', j === k));
    minis.forEach((m, j) => m.setAttribute('aria-selected', String(j === k)));
  };
  minis.forEach((m, k) =>
    m.addEventListener('click', () => {
      if (celular()) vista.scrollTo({ left: k * vista.clientWidth, behavior: 'smooth' });
      marcar(k);
    }),
  );
  // Carrossel no celular: o ponto acompanha o arraste.
  let t = 0;
  vista.addEventListener('scroll', () => {
    if (!celular()) return;
    cancelAnimationFrame(t);
    t = requestAnimationFrame(() => {
      const k = Math.round(vista.scrollLeft / vista.clientWidth);
      minis.forEach((m, j) => m.setAttribute('aria-selected', String(j === k)));
    });
  }, { passive: true });
  // Setas no foco da galeria (desktop)
  vista.addEventListener('keydown', (e) => {
    if (celular() || (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft')) return;
    e.stopPropagation();
    const atual = slides.findIndex((s) => s.classList.contains('ativo'));
    marcar((atual + (e.key === 'ArrowRight' ? 1 : -1) + slides.length) % slides.length);
  });
}

/** Atalhos de teclado da ficha: ← → trocam de peça, Esc volta à linha. */
export function atalhosFicha(raiz: () => HTMLElement | null, acoes: { anterior: () => void; proxima: () => void; fechar: () => void }) {
  document.addEventListener('keydown', (e) => {
    const r = raiz();
    if (!r || e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return;
    const alvo = e.target as HTMLElement;
    if (alvo.closest('input, textarea, select, [contenteditable]')) return;
    if (e.key === 'Escape') acoes.fechar();
    else if (e.key === 'ArrowLeft') acoes.anterior();
    else if (e.key === 'ArrowRight') acoes.proxima();
  });
}
