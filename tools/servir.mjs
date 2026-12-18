// Ambiente local para testar tudo no navegador:  node tools/servir.mjs  (http://localhost:8080)
//  - entrega o site;
//  - simula o envio de e-mail (/api/enviar): usa o MESMO código do Worker, mas em vez de chamar o Brevo
//    grava as mensagens na pasta .dev-emails/ e mostra tudo em http://localhost:8080/caixa
// Não é para produção. Só entrega arquivos de dentro da pasta do projeto.
import http from 'node:http';
import { readFile, stat, mkdir, writeFile, readdir } from 'node:fs/promises';
import { extname, join, normalize, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { processar } from '../servidor/enviar-email.mjs';

const raiz = resolve(fileURLToPath(new URL('..', import.meta.url)));
const porta = Number(process.env.PORT) || 8080;
const pastaEmails = join(raiz, '.dev-emails');
const tipos = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.ico': 'image/x-icon' };
const PERMITIDOS = /^(index\.html|privacidade\.html|css\/|js\/|assets\/)/;
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const env = { BREVO_API_KEY: 'simulado', REMETENTE_EMAIL: 'plano@simulado.local', REMETENTE_NOME: 'Plano de Negócio (teste)', DONO_EMAIL: 'dono@simulado.local', ORIGENS_PERMITIDAS: `http://localhost:${porta},http://127.0.0.1:${porta}` };
let seq = 0;
// "Brevo de mentira": grava a mensagem em disco
async function brevoSimulado(_url, init) {
  const m = JSON.parse(init.body);
  await mkdir(pastaEmails, { recursive: true });
  const id = `${Date.now()}-${++seq}`;
  const anexo = m.attachment && m.attachment[0];
  if (anexo) await writeFile(join(pastaEmails, `${id}.html`), Buffer.from(anexo.content, 'base64'));
  await writeFile(join(pastaEmails, `${id}.json`), JSON.stringify({ para: m.to, assunto: m.subject, corpo: m.htmlContent, anexo: anexo ? `${id}.html` : null, nomeAnexo: anexo && anexo.name }, null, 1));
  return { ok: true };
}

async function caixa() {
  let itens = [];
  try { itens = (await readdir(pastaEmails)).filter((f) => f.endsWith('.json')).sort().reverse(); } catch { /* vazia */ }
  const cards = [];
  for (const f of itens) {
    const m = JSON.parse(await readFile(join(pastaEmails, f), 'utf8'));
    cards.push(`<section style="border:1px solid #ccd;border-radius:10px;margin:1rem 0;padding:1rem;background:#fff"><p style="margin:0;color:#667"><b>Para:</b> ${esc(m.para.map((p) => p.email).join(', '))} &nbsp;·&nbsp; <b>Assunto:</b> ${esc(m.assunto)}</p><div style="margin:.8rem 0;padding:.8rem;background:#f6f8f7;border-radius:8px">${m.corpo}</div>${m.anexo ? `<p>📎 <a href="/caixa/${esc(m.anexo)}" target="_blank">${esc(m.nomeAnexo)}</a> (abre o relatório recebido)</p>` : ''}</section>`);
  }
  return `<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8"><title>Caixa de saída (teste)</title></head><body style="font-family:Arial,sans-serif;max-width:760px;margin:0 auto;padding:1rem;background:#eef2f1"><h1>📬 Caixa de saída (teste local)</h1><p>Aqui aparecem os e-mails que seriam enviados. Nada sai desta máquina. <a href="/">← Voltar ao site</a></p>${cards.join('') || '<p><i>Nenhum e-mail ainda. Finalize um plano e clique em “Enviar para o meu e-mail”.</i></p>'}</body></html>`;
}

http.createServer(async (req, res) => {
  try {
    const caminhoUrl = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    if (caminhoUrl === '/api/enviar') {
      const corpo = await new Promise((ok) => { const b = []; req.on('data', (c) => b.push(c)); req.on('end', () => ok(Buffer.concat(b))); });
      const r = await processar(new Request(`http://localhost:${porta}/api/enviar`, { method: req.method, headers: req.headers, body: ['GET', 'HEAD'].includes(req.method) ? undefined : corpo }), env, { fetch: brevoSimulado });
      res.writeHead(r.status, Object.fromEntries(r.headers)); return res.end(Buffer.from(await r.arrayBuffer()));
    }
    if (caminhoUrl === '/caixa') { res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; img-src data:" }); return res.end(await caixa()); }
    const anexo = /^\/caixa\/(\d+-\d+\.html)$/.exec(caminhoUrl);
    if (anexo) { res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; img-src data:" }); return res.end(await readFile(join(pastaEmails, anexo[1]))); }
    let rel = caminhoUrl.replace(/^\/+/, '') || 'index.html';
    rel = normalize(rel).replace(/\\/g, '/');
    if (rel.startsWith('..') || !PERMITIDOS.test(rel)) { res.writeHead(404); return res.end('Não encontrado'); }
    const caminho = join(raiz, rel);
    if (!caminho.startsWith(raiz)) { res.writeHead(404); return res.end('Não encontrado'); }
    await stat(caminho);
    res.writeHead(200, { 'Content-Type': tipos[extname(caminho)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
    res.end(await readFile(caminho));
  } catch (e) { res.writeHead(404); res.end('Não encontrado'); }
}).listen(porta, '127.0.0.1', () => console.log(`Plano de Negócio em http://localhost:${porta}  ·  caixa de e-mails de teste: http://localhost:${porta}/caixa`));
