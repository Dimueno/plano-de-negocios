// Cloudflare Worker (plano gratuito) que envia o plano por e-mail usando a API do Brevo (plano gratuito).
// Por que existe: a chave da API NÃO pode ficar no site (qualquer um a veria). Ela fica aqui, como segredo.
//
// Variáveis (Cloudflare → Worker → Settings → Variables):
//   BREVO_API_KEY       (segredo)  chave da API v3 do Brevo
//   REMETENTE_EMAIL     e-mail remetente verificado no Brevo
//   REMETENTE_NOME      nome exibido como remetente (ex.: "Plano de Negócio")
//   DONO_EMAIL          e-mail que recebe a cópia (nome, telefone, e-mail e o plano)
//   ORIGENS_PERMITIDAS  endereços do site separados por vírgula (ex.: https://usuario.github.io)
//   LIMITE              (opcional) KV namespace para limitar abusos por IP e por e-mail
//
// Não registra (log) dados pessoais nem o conteúdo do plano.

const MAX_HTML = 900000;       // caracteres do relatório
const MAX_CORPO = 1000000;     // bytes do pedido
const LIMITE_IP_HORA = 6;
const LIMITE_EMAIL_DIA = 3;

const MSG = {
  json: 'Pedido inválido.', origem: 'Origem não autorizada.', config: 'Serviço de e-mail não configurado.',
  nome: 'Informe o nome completo.', telefone: 'Informe um telefone válido.', email: 'Informe um e-mail válido.',
  aceite: 'É necessário concordar com o envio.', html: 'Relatório ausente ou grande demais.', conteudo: 'Conteúdo do relatório não permitido.',
  limite: 'Muitas tentativas. Tente novamente mais tarde.', falha: 'Não foi possível enviar o e-mail agora. Baixe o relatório e tente novamente mais tarde.', metodo: 'Método não permitido.'
};

export const esc = (s) => String(s === null || s === undefined ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
const corta = (s, n) => String(s === null || s === undefined ? '' : s).replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, n);
export const emailValido = (v) => /^[^\s@<>",;:]{1,64}@[^\s@<>",;:]+\.[^\s@<>",;:]{2,}$/.test(v) && v.length <= 120;

// O relatório vem do navegador de quem preenche, então é tratado como não confiável:
// nada de scripts, formulários, atributos de evento nem endereços externos.
export function htmlSeguro(html) {
  if (/<\s*(script|iframe|object|embed|form|link|base|frame|applet)\b/i.test(html)) return false;
  if (/<\s*meta\b[^>]*http-equiv/i.test(html)) return false;
  if (/<[^>]*\son[a-z]+\s*=/i.test(html)) return false;
  if (/javascript:|vbscript:/i.test(html)) return false;
  if (/(src|href|action|poster)\s*=\s*["']?\s*(https?:|\/\/)/i.test(html)) return false;
  if (/url\(\s*["']?\s*(https?:|\/\/)/i.test(html)) return false;
  if (/@import/i.test(html)) return false;
  return true;
}

export function validar(c) {
  if (!c || typeof c !== 'object') return { erro: 'json' };
  if (corta(c.website, 50)) return { erro: 'json' };                       // isca (honeypot): robôs preenchem
  const nome = corta(c.nome, 100), tel = corta(c.telefone, 30), email = corta(c.email, 120).toLowerCase();
  if (nome.length < 3) return { erro: 'nome' };
  if (tel.replace(/\D/g, '').length < 8 || tel.replace(/\D/g, '').length > 15) return { erro: 'telefone' };
  if (!emailValido(email)) return { erro: 'email' };
  if (c.aceite !== true) return { erro: 'aceite' };
  if (typeof c.html !== 'string' || c.html.length < 200 || c.html.length > MAX_HTML) return { erro: 'html' };
  if (!htmlSeguro(c.html)) return { erro: 'conteudo' };
  const r = c.resumo && typeof c.resumo === 'object' ? c.resumo : {};
  const resumo = {};
  ['empresa', 'investimento', 'faturamento', 'resultado', 'equilibrio', 'rentabilidade', 'retorno'].forEach((k) => { resumo[k] = corta(r[k], 80); });
  const arquivo = (corta(c.arquivoNome, 80).replace(/[^\w.\-]+/g, '-').replace(/^-+|-+$/g, '') || 'plano-de-negocio') ;
  return { dados: { nome, telefone: tel, email, html: c.html, resumo, arquivo: /\.html$/i.test(arquivo) ? arquivo : arquivo + '.html' } };
}

function base64(texto) {
  const bytes = new TextEncoder().encode(texto);
  let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
  return btoa(bin);
}

const linha = (rot, val) => (val ? `<tr><td style="padding:6px 10px;color:#5b6b67;border-bottom:1px solid #e3ebe8">${esc(rot)}</td><td style="padding:6px 10px;text-align:right;font-weight:600;border-bottom:1px solid #e3ebe8">${esc(val)}</td></tr>` : '');

export function montarEmails(d, env) {
  const r = d.resumo, empresa = r.empresa || 'seu negócio';
  const tabela = `<table style="border-collapse:collapse;width:100%;max-width:480px;font-size:14px">${linha('Investimento total', r.investimento)}${linha('Faturamento mensal estimado', r.faturamento)}${linha('Resultado operacional mensal', r.resultado)}${linha('Ponto de equilíbrio (mensal)', r.equilibrio)}${linha('Rentabilidade', r.rentabilidade)}${linha('Prazo de retorno', r.retorno)}</table>`;
  const remetente = { name: corta(env.REMETENTE_NOME, 60) || 'Plano de Negócio', email: env.REMETENTE_EMAIL };
  const anexo = [{ name: d.arquivo, content: base64(d.html) }];
  const moldura = (corpo) => `<div style="font-family:Arial,Helvetica,sans-serif;color:#1d2b28;line-height:1.5;max-width:560px">${corpo}</div>`;
  const pessoa = {
    sender: remetente, to: [{ email: d.email, name: d.nome }],
    subject: `Seu plano de negócio — ${empresa}`,
    htmlContent: moldura(`<h2 style="color:#0a4d42;margin:0 0 8px">Seu plano de negócio está pronto</h2>
      <p>Olá, ${esc(d.nome)}! Em anexo está o relatório completo do plano <strong>${esc(empresa)}</strong>. Abra o arquivo no navegador e, para obter um PDF, use <em>Imprimir → Salvar como PDF</em>.</p>
      ${tabela}
      <p style="margin-top:18px;font-size:13px;color:#5b6b67">Os números são estimativas informadas por você e não substituem a orientação de um contador ou consultor.</p>
      <p style="font-size:12px;color:#8a9591">Você recebeu esta mensagem porque este e-mail foi informado ao finalizar um plano na ferramenta. Se não foi você, ignore-a.</p>`),
    attachment: anexo
  };
  const dono = {
    sender: remetente, to: [{ email: env.DONO_EMAIL }],
    subject: `Novo plano gerado: ${empresa} — ${d.nome}`.slice(0, 150),
    htmlContent: moldura(`<h3 style="margin:0 0 8px">Novo plano finalizado</h3>
      <table style="border-collapse:collapse;font-size:14px">${linha('Nome', d.nome)}${linha('Telefone', d.telefone)}${linha('E-mail', d.email)}${linha('Empresa', empresa)}</table>
      <h4 style="margin:16px 0 6px">Resumo</h4>${tabela}`),
    attachment: anexo
  };
  return { pessoa, dono };
}

async function sha(texto) {
  const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(texto));
  return Array.from(new Uint8Array(b)).slice(0, 12).map((x) => x.toString(16).padStart(2, '0')).join('');
}

async function limitar(kv, chave, max, ttl) {
  if (!kv) return true;                                    // sem KV: sem limite (configure o KV em produção)
  const atual = Number(await kv.get(chave)) || 0;
  if (atual >= max) return false;
  await kv.put(chave, String(atual + 1), { expirationTtl: ttl });
  return true;
}

export async function processar(req, env, deps) {
  const f = (deps && deps.fetch) || globalThis.fetch;
  const permitidas = String(env.ORIGENS_PERMITIDAS || '').split(',').map((s) => s.trim().replace(/\/$/, '')).filter(Boolean);
  const origem = (req.headers.get('Origin') || '').replace(/\/$/, '');
  const cors = (extra) => {
    const h = { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'Vary': 'Origin' };
    if (origem && permitidas.indexOf(origem) >= 0) { h['Access-Control-Allow-Origin'] = origem; h['Access-Control-Allow-Methods'] = 'POST, OPTIONS'; h['Access-Control-Allow-Headers'] = 'Content-Type'; h['Access-Control-Max-Age'] = '600'; }
    return Object.assign(h, extra || {});
  };
  const resp = (status, obj) => new Response(status === 204 ? null : JSON.stringify(obj), { status, headers: cors() });
  const falha = (status, chave) => resp(status, { ok: false, erro: MSG[chave] });

  if (!env.BREVO_API_KEY || !env.REMETENTE_EMAIL || !env.DONO_EMAIL || !permitidas.length) return falha(500, 'config');
  if (!origem || permitidas.indexOf(origem) < 0) return falha(403, 'origem');
  if (req.method === 'OPTIONS') return resp(204);
  if (req.method !== 'POST') return falha(405, 'metodo');

  const texto = await req.text();
  if (texto.length > MAX_CORPO) return falha(413, 'html');
  let corpo;
  try { corpo = JSON.parse(texto); } catch (_) { return falha(400, 'json'); }
  const v = validar(corpo);
  if (v.erro) return falha(400, v.erro);
  const d = v.dados;

  const ip = req.headers.get('CF-Connecting-IP') || 'desconhecido';
  const hora = Math.floor(Date.now() / 3600000), dia = Math.floor(Date.now() / 86400000);
  if (!(await limitar(env.LIMITE, `ip:${await sha(ip)}:${hora}`, LIMITE_IP_HORA, 3700))
    || !(await limitar(env.LIMITE, `em:${await sha(d.email)}:${dia}`, LIMITE_EMAIL_DIA, 90000))) return falha(429, 'limite');

  const { pessoa, dono } = montarEmails(d, env);
  const enviar = async (msg) => {
    const r = await f('https://api.brevo.com/v3/smtp/email', { method: 'POST', headers: { 'api-key': env.BREVO_API_KEY, 'content-type': 'application/json', accept: 'application/json' }, body: JSON.stringify(msg) });
    if (!r.ok) throw new Error('brevo-' + r.status);
  };
  try {
    await enviar(pessoa);
  } catch (e) {
    console.error('falha ao enviar para a pessoa:', e && e.message);   // só o código, sem dados pessoais
    return falha(502, 'falha');
  }
  try { await enviar(dono); } catch (e) { console.error('falha ao enviar cópia ao dono:', e && e.message); }
  return resp(200, { ok: true });
}

export default { fetch: (req, env) => processar(req, env) };
