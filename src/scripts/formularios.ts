// Envio dos formulários (contato, newsletter, cadastro de arquitetos) para o endpoint do Worker.
// Sem JS, o formulário faz um POST comum e o Worker responde com uma página simples.
document.querySelectorAll<HTMLFormElement>('form[data-form-api]').forEach((form) => {
  const status = form.querySelector<HTMLElement>('[data-form-status]');
  const botao = form.querySelector<HTMLButtonElement>('button[type="submit"]');
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!form.reportValidity()) return;
    botao?.setAttribute('disabled', '');
    if (status) { status.textContent = 'Enviando…'; delete status.dataset.tipo; }
    try {
      const resp = await fetch(form.action, {
        method: 'POST',
        headers: { Accept: 'application/json' },
        body: new FormData(form),
      });
      const json = await resp.json().catch(() => ({}));
      if (!resp.ok || !json.ok) throw new Error(json.erro || 'Falha no envio');
      form.reset();
      if (status) { status.textContent = form.dataset.sucesso || 'Mensagem enviada. Obrigado!'; status.dataset.tipo = 'ok'; }
    } catch {
      if (status) { status.textContent = 'Não foi possível enviar agora. Tente novamente ou fale pelo WhatsApp.'; status.dataset.tipo = 'erro'; }
    } finally {
      botao?.removeAttribute('disabled');
    }
  });
});
