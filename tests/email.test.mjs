// Testes do Worker de e-mail, com o Brevo simulado (nenhuma chamada real é feita).
import test from 'node:test';
import assert from 'node:assert/strict';
import { processar, htmlSeguro, validar } from '../servidor/enviar-email.mjs';

const ORIGEM = 'https://exemplo.github.io';
const env = (extra) => Object.assign({ BREVO_API_KEY: 'chave-secreta-de-teste', REMETENTE_EMAIL: 'plano@exemplo.com', REMETENTE_NOME: 'Plano de Negócio', DONO_EMAIL: 'dono@exemplo.com', ORIGENS_PERMITIDAS: ORIGEM }, extra);
const HTML_OK = '<!DOCTYPE html><html><head><meta charset="utf-8"><style>.a{color:red}</style></head><body><article>' + 'Plano de negócio '.repeat(30) + '<img src="data:image/jpeg;base64,AAAA"></article></body></html>';
const corpo = (extra) => Object.assign({ nome: 'Maria da Silva', telefone: '(31) 99999-1234', email: 'Maria@Exemplo.com', aceite: true, arquivoNome: 'cafe-plano.html', html: HTML_OK, website: '', resumo: { empresa: 'Café <b>X</b>', investimento: 'R$ 85.000,00', faturamento: 'R$ 66.300,00' } }, extra);
const pedido = (c, opt) => new Request('https://worker.exemplo.workers.dev/', Object.assign({ method: 'POST', headers: { 'Content-Type': 'application/json', Origin: ORIGEM, 'CF-Connecting-IP': '1.2.3.4' }, body: JSON.stringify(c) }, opt));
function brevoFalso(falharNaChamada) {
  const chamadas = [];
  const fetch = async (url, init) => { chamadas.push({ url, init, corpo: JSON.parse(init.body) }); return { ok: falharNaChamada !== chamadas.length }; };
  return { fetch, chamadas };
}
class KV { constructor() { this.m = new Map(); } async get(k) { return this.m.get(k) ?? null; } async put(k, v) { this.m.set(k, v); } }

test('envia dois e-mails: um para a pessoa (com anexo) e uma cópia para o dono', async () => {
  const b = brevoFalso();
  const r = await processar(pedido(corpo()), env(), { fetch: b.fetch });
  assert.equal(r.status, 200);
  assert.deepEqual(await r.json(), { ok: true });
  assert.equal(b.chamadas.length, 2);
  const [p, d] = b.chamadas;
  assert.equal(p.url, 'https://api.brevo.com/v3/smtp/email');
  assert.equal(p.init.headers['api-key'], 'chave-secreta-de-teste');
  assert.equal(p.corpo.to[0].email, 'maria@exemplo.com');              // normalizado em minúsculas
  assert.equal(p.corpo.attachment[0].name, 'cafe-plano.html');
  assert.equal(Buffer.from(p.corpo.attachment[0].content, 'base64').toString('utf8'), HTML_OK);
  assert.equal(d.corpo.to[0].email, 'dono@exemplo.com');
  assert.match(d.corpo.htmlContent, /Maria da Silva/);
  assert.match(d.corpo.htmlContent, /\(31\) 99999-1234/);
});

test('texto digitado é escapado no corpo do e-mail (sem HTML injetado)', async () => {
  const b = brevoFalso();
  await processar(pedido(corpo({ nome: 'Ana <script>x</script>' })), env(), { fetch: b.fetch });
  const html = b.chamadas[0].corpo.htmlContent;
  assert.ok(!/<script>/.test(html));
  assert.match(html, /Café &lt;b&gt;X&lt;\/b&gt;/);
});

test('recusa origem não autorizada e não chama o Brevo', async () => {
  const b = brevoFalso();
  const r = await processar(pedido(corpo(), { headers: { 'Content-Type': 'application/json', Origin: 'https://malicioso.com' } }), env(), { fetch: b.fetch });
  assert.equal(r.status, 403);
  assert.equal(b.chamadas.length, 0);
  assert.equal(r.headers.get('Access-Control-Allow-Origin'), null);
});

test('sem configuração de origens o serviço não funciona como relé aberto', async () => {
  const b = brevoFalso();
  const r = await processar(pedido(corpo()), env({ ORIGENS_PERMITIDAS: '' }), { fetch: b.fetch });
  assert.equal(r.status, 500);
  assert.equal(b.chamadas.length, 0);
});

test('CORS: preflight responde só para a origem permitida', async () => {
  const r = await processar(new Request('https://w/', { method: 'OPTIONS', headers: { Origin: ORIGEM } }), env(), {});
  assert.equal(r.status, 204);
  assert.equal(r.headers.get('Access-Control-Allow-Origin'), ORIGEM);
});

test('validações: nome, telefone, e-mail, aceite e isca (honeypot)', async () => {
  for (const [extra, status] of [[{ nome: 'Al' }, 400], [{ telefone: '123' }, 400], [{ email: 'invalido' }, 400], [{ email: 'a@b.c' }, 400], [{ aceite: false }, 400], [{ website: 'http://spam' }, 400]]) {
    const b = brevoFalso();
    const r = await processar(pedido(corpo(extra)), env(), { fetch: b.fetch });
    assert.equal(r.status, status, JSON.stringify(extra));
    assert.equal(b.chamadas.length, 0);
  }
});

test('relatório com conteúdo ativo ou endereço externo é recusado', () => {
  const ruins = ['<script>alert(1)</script>', '<img src=x onerror=alert(1)>', '<a href="javascript:alert(1)">x</a>', '<img src="https://evil.com/p.png">', '<iframe src="x"></iframe>', '<form action="x"></form>', '<style>@import url(http://evil)</style>', '<div style="background:url(https://evil/x)">', '<meta http-equiv="refresh" content="0;url=x">', '<link rel="stylesheet" href="x">'];
  ruins.forEach((r) => assert.equal(htmlSeguro(HTML_OK + r), false, r));
  assert.equal(htmlSeguro(HTML_OK), true);
  // texto do usuário já chega escapado: "onclick=" digitado como texto não é tag
  assert.equal(htmlSeguro(HTML_OK + '<p>use onclick= para eventos &lt;b&gt;</p>'), true);
  assert.equal(validar(corpo({ html: HTML_OK + '<script>1</script>' })).erro, 'conteudo');
});

test('limites por IP e por e-mail (com KV)', async () => {
  const kv = new KV();
  const b = brevoFalso();
  let ultimo;
  for (let i = 0; i < 4; i++) ultimo = await processar(pedido(corpo()), env({ LIMITE: kv }), { fetch: b.fetch });
  assert.equal(ultimo.status, 429);            // o 4º envio do mesmo e-mail no dia é barrado (limite 3)
  const outro = await processar(pedido(corpo({ email: 'outra@exemplo.com' })), env({ LIMITE: kv }), { fetch: b.fetch });
  assert.equal(outro.status, 200);
});

test('falha ao enviar para a pessoa devolve erro; falha só na cópia do dono não atrapalha', async () => {
  let b = brevoFalso(1);                        // 1ª chamada (pessoa) falha
  let r = await processar(pedido(corpo()), env(), { fetch: b.fetch });
  assert.equal(r.status, 502);
  assert.equal(b.chamadas.length, 1);
  b = brevoFalso(2);                            // 2ª chamada (dono) falha
  r = await processar(pedido(corpo()), env(), { fetch: b.fetch });
  assert.equal(r.status, 200);
});

test('a chave e dados pessoais não aparecem na resposta', async () => {
  const b = brevoFalso();
  const r = await processar(pedido(corpo()), env(), { fetch: b.fetch });
  const t = await r.text();
  assert.ok(!t.includes('chave-secreta') && !t.includes('Maria'));
});
