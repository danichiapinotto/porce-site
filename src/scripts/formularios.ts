/**
 * Envio dos formulários (contato, newsletter, cadastro de arquitetos) para /api/contato.
 * O evento de conversão (generate_lead / sign_up) só dispara depois que o servidor confirma o envio,
 * com o mesmo event_id enviado ao servidor (deduplicação navegador × API de Conversões).
 * Sem JS, o formulário faz um POST comum e o servidor responde com uma página simples.
 */
import { origemParaEnvio, novoEventId } from './origem';

document.querySelectorAll<HTMLFormElement>('form[data-form-api]').forEach((form) => {
  const status = form.querySelector<HTMLElement>('[data-form-status]');
  const botao = form.querySelector<HTMLButtonElement>('button[type="submit"]');
  const sucesso = document.getElementById(form.dataset.sucessoId || '');
  let eventId = '';

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!form.reportValidity()) return;
    botao?.setAttribute('disabled', '');
    if (status) { status.textContent = 'Enviando…'; delete status.dataset.tipo; }
    eventId ||= novoEventId();
    const dados = Object.fromEntries(new FormData(form).entries()) as Record<string, string>;
    const corpo = { ...dados, newsletter: dados.newsletter === 'on' || dados.tipo === 'newsletter', event_id: eventId, pagina: location.href, origem: origemParaEnvio() };
    try {
      const resp = await fetch(form.action, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(corpo) });
      const json = await resp.json().catch(() => ({}));
      if (!resp.ok || !json.ok) throw new Error(json.erro || 'Falha no envio');
      document.dispatchEvent(new CustomEvent('porce:lead', {
        detail: { tipo: corpo.tipo || 'contato', newsletter: corpo.newsletter, event_id: eventId, email: dados.email, telefone: dados.whatsapp || dados.telefone, nome: dados.nome, assunto: dados.assunto },
      }));
      eventId = '';
      form.reset();
      if (sucesso) { form.hidden = true; sucesso.hidden = false; sucesso.focus(); }
      else if (status) { status.textContent = form.dataset.sucesso || 'Enviado. Obrigado!'; status.dataset.tipo = 'ok'; }
    } catch (erro) {
      if (status) {
        status.textContent = erro instanceof Error && erro.message !== 'Falha no envio' && erro.message.length < 80 ? erro.message : 'Não foi possível enviar agora. Tente novamente em instantes.';
        status.dataset.tipo = 'erro';
      }
    } finally {
      botao?.removeAttribute('disabled');
    }
  });
});
