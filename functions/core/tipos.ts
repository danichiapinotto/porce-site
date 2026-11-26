/**
 * Contratos das funções /api/* — sem nada de Cloudflare ou AWS.
 * Os adaptadores (functions/cloudflare/worker.ts e functions/aws/lambda.ts) traduzem
 * a requisição da plataforma para estes tipos e chamam as funções de functions/core.
 */
export interface Requisicao {
  metodo: string;
  caminho: string;
  cabecalhos: Record<string, string>; // nomes em minúsculas
  corpo: string;
  ip: string;
}

export interface Resposta {
  status: number;
  cabecalhos: Record<string, string>;
  /** Set-Cookie pode repetir: fica separado */
  cookies?: string[];
  corpo: string;
}

/** Envio de e-mail: log (fase 1), Amazon SES (fase 2) ou outro provedor. */
export interface Mensageiro {
  enviar(m: { para: string; assunto: string; texto: string; responderPara?: string }): Promise<void>;
}

/** Ferramenta de e-mail marketing (futura). Por enquanto, um adaptador vazio. */
export interface Newsletter {
  inscrever(c: { email: string; nome?: string; origem?: unknown }): Promise<void>;
}

export interface Config {
  CONTACT_TO?: string;
  CONTACT_FROM?: string;
  /** URL do sistema de rastreamento da Porcê (ex.: https://traqueamento-api-porce.pages.dev) */
  EVENTOS_ORIGEM?: string;
  /** Chave combinada com o sistema de rastreamento para aceitar o IP repassado */
  EVENTOS_PROXY_KEY?: string;
  /** Limite de envios de formulário por IP a cada 10 min (padrão 5) */
  CONTATO_LIMITE?: string;
}

export const json = (dados: unknown, status = 200, extra: Record<string, string> = {}): Resposta => ({
  status,
  cabecalhos: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...extra },
  corpo: JSON.stringify(dados),
});
