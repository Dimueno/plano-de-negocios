/* Aplicação: planos salvos no navegador, navegação, eventos e relatório. */
(function () {
  'use strict';
  const U = PNUtil, CFG = PNConfig, M = PNModelo, C = PNCalc, UI = PNUI;

  const KEY_IDX = 'pn1:idx', KEY_P = 'pn1:p:', KEY_BV = 'pn1:boasvindas', KEY_BK = 'pn1:bk:', KEY_BKT = 'pn1:bkt:', KEY_EXP = 'pn1:exp:', KEY_ULT = 'pn1:ult', KEY_TEMA = 'pn1:tema';
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));

  // ---------- armazenamento (localStorage com plano B em memória) ----------
  const memoria = {};
  let semArmazenamento = false;
  function lsGet(k) { try { const v = localStorage.getItem(k); return v === null ? (memoria[k] === undefined ? null : memoria[k]) : v; } catch (_) { semArmazenamento = true; return memoria[k] === undefined ? null : memoria[k]; } }
  function lsSet(k, v) { try { localStorage.setItem(k, v); delete memoria[k]; return true; } catch (_) { memoria[k] = v; semArmazenamento = true; return false; } }
  function lsDel(k) { try { localStorage.removeItem(k); } catch (_) { /* ignora */ } delete memoria[k]; }

  let idx = { ativo: null, lista: [] };
  let plano = null, R = null, avisos = [], prog = {};
  let secao = 's1';
  const raiz = $('#conteudo');

  function lerIdx() {
    try {
      const o = JSON.parse(lsGet(KEY_IDX) || 'null');
      if (o && Array.isArray(o.lista)) idx = { ativo: o.ativo, lista: o.lista.filter((x) => x && typeof x.id === 'string') };
    } catch (_) { /* índice corrompido: recomeça */ }
  }
  function gravarIdx() { lsSet(KEY_IDX, JSON.stringify(idx)); }

  let recuperado = false;
  function lerPlano(id) {
    recuperado = false;
    const tentar = (k) => { try { const raw = lsGet(k); return raw ? M.normalizar(JSON.parse(raw)) : null; } catch (_) { return null; } };
    const p = tentar(KEY_P + id);
    if (p) return p;
    const b = tentar(KEY_BK + id);          // cópia de segurança automática
    if (b) recuperado = true;
    return b;
  }
  let planoId = null, ultimoGravado = '';
  function gravarPlano() {
    if (!plano) return;
    plano.atualizado = Date.now();
    const novo = JSON.stringify(plano);
    const antigo = lsGet(KEY_P + planoId);
    if (antigo && antigo !== novo && Date.now() - Number(lsGet(KEY_BKT + planoId) || 0) > 60000) {
      try { JSON.parse(antigo); lsSet(KEY_BK + planoId, antigo); lsSet(KEY_BKT + planoId, String(Date.now())); } catch (_) { /* cópia anterior inválida: não propaga */ }
    }
    ultimoGravado = novo;
    const ok = lsSet(KEY_P + planoId, novo);
    const it = idx.lista.filter((x) => x.id === planoId)[0];
    if (it) { it.nome = plano.nome; it.atualizado = plano.atualizado; }
    gravarIdx();
    estadoSalvo(ok);
  }
  const gravarDepois = U.debounce(gravarPlano, 350);

  function estadoSalvo(ok) {
    const el = $('#estado-salvo');
    if (!el) return;
    el.textContent = ok ? 'Salvo neste navegador ' + new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }) : '⚠ Não foi possível salvar no navegador — exporte um arquivo para não perder o trabalho.';
    el.classList.toggle('ruim', !ok);
  }

  function criarPlano(p) {
    planoId = U.uid();
    plano = p;
    idx.lista.push({ id: planoId, nome: p.nome, atualizado: Date.now() });
    idx.ativo = planoId;
    gravarPlano();
  }
  function abrir(id) {
    const p = lerPlano(id);
    if (!p) { alert('Não foi possível abrir este plano.'); return; }
    planoId = id; plano = p; idx.ativo = id; gravarIdx();
    atualizarSeletor(); renderizar(true);
  }

  // ---------- cálculo e atualização ----------
  function recalcular() {
    R = C.calcular(plano);
    avisos = C.avisos(plano, R);
    prog = C.progresso(plano, R);
    UI.atualizarSaidas(raiz, plano, R, avisos, prog);
    atualizarNav();
    verBackup();
  }

  // lembra de baixar um backup quando já há bastante trabalho e nenhum backup recente
  let adiouBackup = false;
  function verBackup() {
    const vs = Object.keys(prog).map((k) => prog[k]);
    const media = vs.reduce((a, b) => a + b, 0) / (vs.length || 1);
    const ultimo = Number(lsGet(KEY_EXP + planoId) || 0);
    $('#faixa-backup').hidden = adiouBackup || media < 25 || (Date.now() - ultimo < 24 * 3600 * 1000);
  }
  $('#fx-baixar').addEventListener('click', () => $('#bt-exportar').click());
  $('#fx-depois').addEventListener('click', () => { adiouBackup = true; $('#faixa-backup').hidden = true; });

  function aviso(msg) { const f = $('#faixa-info'); f.textContent = msg; f.hidden = false; }

  // ---------- navegação ----------
  const ITENS_NAV = CFG.secoes.map((s) => ({ id: s.id, rot: `${s.num}. ${s.titulo}` }))
    .concat([{ id: 'revisao', rot: 'Revisão', especial: true }, { id: 'relatorio', rot: 'Relatório final', especial: true }]);

  function montarNav() {
    $('#nav').innerHTML = ITENS_NAV.map((i) => `<a href="#${i.id}" data-nav="${i.id}" class="${i.especial ? 'esp' : ''}"><span class="nome">${U.esc(i.rot)}</span><span class="sel" data-pg="${i.id}"></span></a>`).join('');
  }
  function atualizarNav() {
    $$('[data-nav]').forEach((a) => a.classList.toggle('ativo', a.dataset.nav === secao));
    $$('[data-pg]').forEach((el) => {
      const id = el.dataset.pg;
      if (id === 'revisao') { const n = avisos.filter((a) => a.nivel !== 'info').length; el.textContent = n ? String(n) : '✓'; el.className = 'sel ' + (n ? 'alerta' : 'ok'); return; }
      if (id === 'relatorio') { el.textContent = ''; return; }
      const v = prog[id] || 0;
      el.textContent = v >= 100 ? '✓' : v + '%';
      el.className = 'sel ' + (v >= 100 ? 'ok' : v > 0 ? 'parcial' : '');
    });
  }

  function ir(id, semScroll) {
    if (!ITENS_NAV.some((i) => i.id === id)) id = 's1';
    secao = id;
    lsSet(KEY_ULT, id);
    if (location.hash !== '#' + id) history.replaceState(null, '', '#' + id);
    renderizar(false);
    $('#menu').classList.remove('aberto');
    if (!semScroll) window.scrollTo(0, 0);
  }

  function renderizar(todo) {
    if (!plano) return;
    R = C.calcular(plano);
    avisos = C.avisos(plano, R);
    prog = C.progresso(plano, R);
    if (secao === 'relatorio' && !contatoOk()) {
      document.body.classList.remove('modo-rel');
      raiz.innerHTML = `<header class="sec-head"><span class="num">📄</span><div><h2>Relatório final</h2><p>Falta só um passo: identifique-se para liberar o seu plano completo.</p></div></header>` + UI.montar('contato', plano, R) + `<p class="no-print"><button type="button" class="sec" data-go-sec="revisao">← Voltar à revisão</button></p>`;
    } else if (secao === 'relatorio') {
      raiz.innerHTML = `<div class="barra-rel no-print"><button type="button" class="prim" data-act="imprimir">🖨 Imprimir / Salvar como PDF</button><button type="button" class="prim" data-act="baixar">⬇ Baixar relatório (arquivo HTML)</button>${urlEnvio() ? '<button type="button" class="prim" data-act="enviar">✉ Enviar para o meu e-mail</button>' : ''}<button type="button" class="sec" data-go-sec="revisao">← Voltar à revisão</button><span class="dica">No diálogo de impressão, escolha “Salvar como PDF”.</span></div><p class="msg no-print" data-envio role="status"></p>${PNRelatorio.gerar(plano, R, avisos, prog)}`;
      document.body.classList.add('modo-rel');
      document.title = `Plano de Negócio — ${plano.s1.empresa.nome || plano.nome}`;
    } else {
      document.body.classList.remove('modo-rel');
      document.title = 'Plano de Negócio — passo a passo';
      raiz.innerHTML = UI.montar(secao, plano, R) + rodapeNav();
      UI.atualizarSaidas(raiz, plano, R, avisos, prog);
    }
    atualizarNav();
    if (todo) window.scrollTo(0, 0);
  }

  function rodapeNav() {
    const i = ITENS_NAV.findIndex((x) => x.id === secao);
    const ant = ITENS_NAV[i - 1], prox = ITENS_NAV[i + 1];
    return `<nav class="pager no-print">${ant ? `<a href="#${ant.id}" class="sec">← ${U.esc(ant.rot)}</a>` : '<span></span>'}${prox ? `<a href="#${prox.id}" class="prim">${U.esc(prox.rot)} →</a>` : ''}</nav>`;
  }

  // renderiza de novo a seção atual mantendo posição e foco
  function renderizarMantendo() {
    const y = window.scrollY;
    const ativo = document.activeElement;
    const path = ativo && ativo.dataset ? ativo.dataset.p : null;
    renderizar(false);
    window.scrollTo(0, y);
    if (path) { const el = raiz.querySelector(`[data-p="${path}"]`); if (el) el.focus(); }
  }

  function contatoOk() {
    const c = plano.contato;
    return c.nome.trim().length >= 3 && c.telefone.replace(/\D/g, '').length >= 8 && C.emailValido(c.email) && c.aceite === 1;
  }

  // baixa o relatório como um único arquivo HTML (com o estilo embutido), que abre em qualquer navegador
  function montarHtmlRelatorio() {
    let css = '';
    Array.from(document.styleSheets).forEach((s) => { try { Array.from(s.cssRules).forEach((r) => { css += r.cssText + '\n'; }); } catch (_) { /* ignora */ } });
    const corpo = PNRelatorio.gerar(plano, R, avisos, prog);
    const titulo = 'Plano de Negócio — ' + (plano.s1.empresa.nome || plano.nome);
    const html = '<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>' + U.esc(titulo) + '</title><style>' + css + '\nbody{background:#fff}.arquivo{max-width:900px;margin:0 auto;padding:1rem}.rel{border:0}</style></head><body class="modo-rel"><div class="arquivo">' + corpo + '</div></body></html>';
    return { html: html, nome: nomeArquivo(plano.s1.empresa.nome || plano.nome) + '-plano-de-negocio.html' };
  }
  function baixarRelatorio() {
    const rel = montarHtmlRelatorio();
    const html = rel.html;
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([html], { type: 'text/html;charset=utf-8' }));
    a.download = rel.nome;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }
  (function medirRodape() {
    const r = document.querySelector('.rodape'), t = document.querySelector('.topo');
    if (!r) return;
    const medir = () => { document.documentElement.style.setProperty('--h-rodape', r.offsetHeight + 'px'); if (t) document.documentElement.style.setProperty('--h-topo', t.offsetHeight + 'px'); };
    medir();
    if (window.ResizeObserver) new ResizeObserver(medir).observe(r); else window.addEventListener('resize', medir);
  })();
  // endereço do envio: no computador local usa o simulador; online usa o Worker configurado
  function urlEnvio() {
    const local = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
    return local ? '/api/enviar' : ((window.PNConfig && PNConfig.envio && PNConfig.envio.url) || '');
  }
  async function enviarPorEmail(btn) {
    const msg = raiz.querySelector('[data-envio]');
    const dizer = (t, ok) => { msg.textContent = t; msg.className = 'msg ' + (ok ? 'ok' : 'ruim'); };
    const url = urlEnvio();
    if (!url) { dizer('O envio por e-mail não está disponível. Use o botão de baixar o relatório.', false); return; }
    if (!contatoOk()) { dizer('Preencha seus dados de contato para enviar.', false); return; }
    btn.disabled = true; dizer('Enviando…', true);
    try {
      const rel = montarHtmlRelatorio(), c = plano.contato, ind = R.indicadores, B = U.brl;
      const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({
        nome: c.nome.trim(), telefone: c.telefone.trim(), email: c.email.trim(), aceite: c.aceite === 1, website: '',
        arquivoNome: rel.nome, html: rel.html,
        resumo: { empresa: plano.s1.empresa.nome || plano.nome, investimento: B(R.investimento.total), faturamento: B(R.receita), resultado: B(R.dre.resultado), equilibrio: ind.peMensal ? B(ind.peMensal) : '—', rentabilidade: U.pct(ind.rentabilidadeAnual) + ' ao ano', retorno: ind.retornoAnos === null ? 'sem retorno com o resultado atual' : U.num2(ind.retornoAnos) + ' anos' }
      }) });
      const j = await r.json().catch(() => ({}));
      if (r.ok && j.ok) dizer('Pronto! Enviamos o plano para ' + c.email.trim() + '. Confira também a caixa de spam.', true);
      else dizer((j && j.erro) || 'Não foi possível enviar agora. Baixe o relatório.', false);
    } catch (_) { dizer('Sem conexão com o serviço de e-mail. Baixe o relatório e tente enviar depois.', false); }
    btn.disabled = false;
  }
  function nomeArquivo(s) { return String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-zA-Z0-9]+/g, '-').replace(/^-|-$/g, '').toLowerCase() || 'plano'; }

  // ---------- edição ----------
  const MODELOS = {
    item: M.novoItem, material: M.novoMaterial, produto: M.novoProduto, socio: M.novoSocio, conc: M.novaConc, forn: M.novoForn,
    pessoal: () => ({ cargo: '', qualif: '' }), mao: () => ({ funcao: '', n: 0, salario: 0, enc: 0 }), rot: M.novaLinhaRoteiro
  };

  function aplicar(el) {
    const path = el.dataset.p, t = el.dataset.t;
    if (!path) return;
    let v;
    if (t === 'check') {
      const arr = (U.getPath(plano, path) || []).slice();
      const val = el.dataset.v, i = arr.indexOf(val);
      if (el.checked && i < 0) arr.push(val); else if (!el.checked && i >= 0) arr.splice(i, 1);
      U.setPath(plano, path, arr);
      if (val === 'Outros') { gravarDepois(); recalcular(); renderizarMantendo(); return; }
      v = null;
    } else if (t === 'radio') {
      if (!el.checked) return;
      U.setPath(plano, path, el.value);
      gravarDepois(); recalcular();
      if (path === 's1.forma') renderizarMantendo();
      return;
    } else if (t === 'money' || t === 'pct' || t === 'int' || t === 'num') {
      v = U.parseBR(el.value);
      const negOk = path.indexOf('s6.') === 0;
      if (!negOk && v < 0) v = 0;
      if (negOk && v < -100) v = -100;
      if (t === 'pct' && v > 1000) v = 1000;
      if (t === 'int') v = Math.round(v);
      if (Math.abs(v) > 1e12) v = 0;
      U.setPath(plano, path, v);
    } else if (t === 'bool') {
      U.setPath(plano, path, el.checked ? 1 : 0);
    } else if (t === 'text' || t === 'area' || t === 'select') {
      U.setPath(plano, path, el.value);
      if (path === 's1.empresa.nome' && plano.nome.indexOf('Novo plano') === 0 && el.value.trim()) { /* nome do plano só muda pelo botão Renomear */ }
    }
    gravarDepois();
    recalcular();
  }

  raiz.addEventListener('input', (ev) => {
    const el = ev.target;
    if (!el.dataset || !el.dataset.p) return;
    const t = el.dataset.t;
    if (t === 'check' || t === 'radio' || t === 'select' || t === 'bool') return;
    aplicar(el);
  });
  raiz.addEventListener('change', (ev) => {
    const el = ev.target;
    if (el.dataset && el.dataset.act === 'img') { carregarImagem(el); return; }
    if (!el.dataset || !el.dataset.p) return;
    const t = el.dataset.t;
    if (t === 'check' || t === 'radio' || t === 'select' || t === 'bool') aplicar(el);
  });
  raiz.addEventListener('focusout', (ev) => {
    const el = ev.target;
    if (!el.dataset || !el.dataset.p) return;
    const t = el.dataset.t;
    if (t === 'money' || t === 'pct' || t === 'int' || t === 'num') el.value = U.paraInput(U.getPath(plano, el.dataset.p), t);
  });
  raiz.addEventListener('focusin', (ev) => {
    const el = ev.target;
    if (el.dataset && el.dataset.t && /^(money|pct|int|num)$/.test(el.dataset.t) && el.select) setTimeout(() => el.select(), 0);
  });

  raiz.addEventListener('click', (ev) => {
    const b = ev.target.closest('[data-act],[data-go],[data-go-sec]');
    if (!b) return;
    if (b.dataset.goSec) { ev.preventDefault(); location.hash = '#' + b.dataset.goSec; return; }
    if (b.dataset.go) {
      ev.preventDefault();
      const alvo = document.getElementById(b.dataset.go);
      if (alvo) { const d = alvo.closest('details'); if (d) d.open = true; alvo.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
      return;
    }
    const act = b.dataset.act;
    if (act === 'imprimir') { window.print(); return; }
    if (act === 'baixar') { baixarRelatorio(); return; }
    if (act === 'enviar') { enviarPorEmail(b); return; }
    if (act === 'liberar') {
      const c = plano.contato, erros = [];
      if (c.nome.trim().length < 3) erros.push('informe seu nome completo');
      if (c.telefone.replace(/\D/g, '').length < 8) erros.push('informe um telefone ou WhatsApp válido');
      if (!C.emailValido(c.email)) erros.push('informe um e-mail válido');
      if (c.aceite !== 1) erros.push('marque a concordância');
      const box = raiz.querySelector('[data-erro-contato]');
      if (erros.length) { box.textContent = 'Para continuar, ' + erros.join('; ') + '.'; return; }
      gravarPlano(); renderizar(true); return;
    }
    if (act === 'rmimg') { plano.s4.layoutImg = ''; gravarPlano(); renderizarMantendo(); return; }
    const path = b.dataset.p, arr = U.getPath(plano, path || '');
    if (!Array.isArray(arr)) return;
    if (act === 'add') {
      if (arr.length >= M.MAX_LINHAS) { alert('Limite de ' + M.MAX_LINHAS + ' linhas atingido nesta tabela.'); return; }
      arr.push(MODELOS[b.dataset.tpl]());
      gravarPlano(); renderizarMantendo();
      const novo = raiz.querySelector(`[data-p^="${path}.${arr.length - 1}."]`);
      if (novo) novo.focus();
    } else if (act === 'del') {
      const i = Number(b.dataset.i);
      const vazio = JSON.stringify(arr[i]) === JSON.stringify(MODELOS[tplDe(path)] ? MODELOS[tplDe(path)]() : null);
      if (!vazio && !confirm('Remover esta linha? Os dados dela serão perdidos.')) return;
      arr.splice(i, 1);
      if (!arr.length) arr.push(MODELOS[tplDe(path)]());
      gravarPlano(); renderizarMantendo();
    }
  });
  function tplDe(path) {
    if (/\.materiais$/.test(path)) return 'material';
    if (/^s5\.(maq|mov|vei|estoque)$/.test(path)) return 'item';
    if (path === 's5.produtos') return 'produto';
    if (path === 's5.mao') return 'mao';
    if (path === 's1.socios') return 'socio';
    if (path === 's2.concorrentes') return 'conc';
    if (path === 's2.fornecedores') return 'forn';
    if (path === 's4.pessoal') return 'pessoal';
    if (/^s9\.roteiro\./.test(path)) return 'rot';
    return 'item';
  }

  // imagem do layout: reduz antes de guardar
  function carregarImagem(input) {
    const f = input.files && input.files[0];
    if (!f) return;
    if (!/^image\/(png|jpeg|webp)$/.test(f.type)) { alert('Use uma imagem PNG, JPG ou WebP.'); input.value = ''; return; }
    if (f.size > 10 * 1024 * 1024) { alert('Imagem muito grande (máximo 10 MB).'); input.value = ''; return; }
    const url = URL.createObjectURL(f);
    const img = new Image();
    img.onload = () => {
      const max = 1000, esc = Math.min(1, max / Math.max(img.width, img.height));
      const cv = document.createElement('canvas');
      cv.width = Math.round(img.width * esc); cv.height = Math.round(img.height * esc);
      const cx = cv.getContext('2d');
      cx.fillStyle = '#fff'; cx.fillRect(0, 0, cv.width, cv.height);
      cx.drawImage(img, 0, 0, cv.width, cv.height);
      URL.revokeObjectURL(url);
      let q = 0.78, data = cv.toDataURL('image/jpeg', q);
      while (data.length > 600000 && q > 0.3) { q -= 0.1; data = cv.toDataURL('image/jpeg', q); }
      plano.s4.layoutImg = data;
      gravarPlano(); renderizarMantendo();
    };
    img.onerror = () => { URL.revokeObjectURL(url); alert('Não foi possível ler a imagem.'); };
    img.src = url;
  }

  // ---------- gerenciador de planos ----------
  function atualizarSeletor() {
    const sel = $('#sel-plano');
    sel.innerHTML = idx.lista.map((x) => `<option value="${U.esc(x.id)}"${x.id === planoId ? ' selected' : ''}>${U.esc(x.nome)}</option>`).join('');
  }
  $('#sel-plano').addEventListener('change', (ev) => { gravarPlano(); abrir(ev.target.value); });

  function nomeValido(s) { return String(s || '').trim().slice(0, 80); }
  $('#bt-novo').addEventListener('click', () => {
    const n = nomeValido(prompt('Nome do novo plano:', 'Novo plano de negócio'));
    if (!n) return;
    gravarPlano(); criarPlano(M.planoNovo(n)); atualizarSeletor(); secao = 's1'; location.hash = '#s1'; renderizar(true);
  });
  $('#bt-renomear').addEventListener('click', () => {
    const n = nomeValido(prompt('Novo nome do plano:', plano.nome));
    if (!n) return;
    plano.nome = n; gravarPlano(); atualizarSeletor();
  });
  $('#bt-duplicar').addEventListener('click', () => {
    gravarPlano();
    const c = M.clone(plano); c.nome = nomeValido(plano.nome + ' (cópia)'); c.criado = Date.now();
    criarPlano(M.normalizar(c)); atualizarSeletor(); renderizar(true);
  });
  $('#bt-excluir').addEventListener('click', () => {
    if (!confirm(`Excluir o plano "${plano.nome}"? Isso não pode ser desfeito. Exporte um arquivo antes se quiser guardar uma cópia.`)) return;
    lsDel(KEY_P + planoId); lsDel(KEY_BK + planoId); lsDel(KEY_BKT + planoId); lsDel(KEY_EXP + planoId);
    idx.lista = idx.lista.filter((x) => x.id !== planoId);
    if (idx.lista.length) { idx.ativo = idx.lista[0].id; gravarIdx(); abrir(idx.ativo); }
    else { criarPlano(M.planoNovo()); atualizarSeletor(); renderizar(true); }
  });
  $('#bt-exemplo').addEventListener('click', () => {
    gravarPlano(); criarPlano(PNExemplo.criar()); atualizarSeletor(); secao = 's1'; location.hash = '#s1'; renderizar(true);
  });

  $('#bt-exportar').addEventListener('click', () => {
    gravarPlano();
    const blob = new Blob([JSON.stringify({ app: 'plano-de-negocios', versao: 1, plano: plano }, null, 1)], { type: 'application/json' });
    const a = document.createElement('a');
    const nome = plano.nome.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-zA-Z0-9]+/g, '-').replace(/^-|-$/g, '').toLowerCase() || 'plano';
    a.href = URL.createObjectURL(blob); a.download = nome + '.plano.json';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    lsSet(KEY_EXP + planoId, String(Date.now()));
    $('#faixa-backup').hidden = true;
  });
  $('#bt-importar').addEventListener('click', () => $('#arq-importar').click());
  $('#arq-importar').addEventListener('change', (ev) => {
    const f = ev.target.files[0];
    ev.target.value = '';
    if (!f) return;
    if (f.size > 6 * 1024 * 1024) { alert('Arquivo muito grande para um plano (máximo 6 MB).'); return; }
    const r = new FileReader();
    r.onload = () => {
      try {
        const o = JSON.parse(String(r.result));
        const bruto = o && o.plano ? o.plano : o;
        if (!bruto || typeof bruto !== 'object' || !bruto.s1 || !bruto.s5) throw new Error('formato');
        const p = M.normalizar(bruto);
        p.nome = nomeValido(bruto.nome) || 'Plano importado';
        gravarPlano(); criarPlano(p); atualizarSeletor(); secao = 's1'; location.hash = '#s1'; renderizar(true);
        alert('Plano importado: ' + p.nome);
      } catch (_) { alert('Este arquivo não parece ser um plano exportado por esta ferramenta.'); }
    };
    r.readAsText(f);
  });

  $('#acoes').addEventListener('click', (ev) => { if (ev.target.closest('button')) $('#acoes').open = false; });
  document.addEventListener('click', (ev) => { const d = $('#acoes'); if (d.open && !d.contains(ev.target)) d.open = false; });
  $('#bt-menu').addEventListener('click', () => $('#menu').classList.toggle('aberto'));
  $('#nav').addEventListener('click', () => $('#menu').classList.remove('aberto'));
  window.addEventListener('hashchange', () => { if (plano) { secao = location.hash.slice(1) || 's1'; ir(secao); } });
  window.addEventListener('beforeprint', () => { if (secao !== 'relatorio') { /* imprime a tela atual */ } });

  // grava na hora ao esconder/fechar a página (não espera o intervalo de 350 ms)
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') gravarPlano(); });
  window.addEventListener('pagehide', gravarPlano);
  // o mesmo plano aberto em outra aba: avisa em vez de sobrescrever em silêncio
  window.addEventListener('storage', (ev) => {
    if (ev.key === KEY_P + planoId && ev.newValue && ev.newValue !== ultimoGravado) aviso('Este plano foi alterado em outra aba ou janela. Feche as outras abas ou recarregue esta página para ver a versão mais recente; continuar editando aqui pode sobrescrever aquelas alterações.');
  });

  // modo escuro
  function aplicarTema(t, gravar) {
    document.documentElement.setAttribute('data-tema', t);
    const b = $('#bt-tema');
    b.textContent = t === 'escuro' ? '☀️' : '🌙';
    b.setAttribute('aria-pressed', t === 'escuro' ? 'true' : 'false');
    b.title = t === 'escuro' ? 'Mudar para o modo claro' : 'Mudar para o modo escuro';
    if (gravar) lsSet(KEY_TEMA, t);
  }
  $('#bt-tema').addEventListener('click', () => aplicarTema(document.documentElement.getAttribute('data-tema') === 'escuro' ? 'claro' : 'escuro', true));
  aplicarTema(document.documentElement.getAttribute('data-tema') || 'claro', false);

  // voltar ao início
  const btTopo = $('#bt-topo');
  window.addEventListener('scroll', () => { btTopo.hidden = window.scrollY < 500; }, { passive: true });
  btTopo.addEventListener('click', () => { window.scrollTo({ top: 0, behavior: 'smooth' }); const c = document.getElementById('conteudo'); if (c) c.focus({ preventScroll: true }); });

  // boas-vindas
  function boasVindas() {
    if (lsGet(KEY_BV)) return;
    const b = $('#boasvindas');
    b.hidden = false;
    $('#bv-fechar').addEventListener('click', () => { b.hidden = true; lsSet(KEY_BV, '1'); });
    $('#bv-exemplo').addEventListener('click', () => { b.hidden = true; lsSet(KEY_BV, '1'); $('#bt-exemplo').click(); });
  }

  // ---------- início ----------
  function iniciar() {
    montarNav();
    lerIdx();
    const id = idx.ativo && idx.lista.some((x) => x.id === idx.ativo) ? idx.ativo : (idx.lista[0] && idx.lista[0].id);
    const p = id ? lerPlano(id) : null;
    if (p) { planoId = id; plano = p; } else { idx.lista = []; criarPlano(M.planoNovo()); }
    atualizarSeletor();
    secao = location.hash.slice(1) || lsGet(KEY_ULT) || 's1';
    if (!ITENS_NAV.some((i) => i.id === secao)) secao = 's1';
    renderizar(false);
    if (recuperado) { gravarPlano(); aviso('Encontramos um problema nos dados salvos e recuperamos a cópia de segurança mais recente. Confira se o seu último trabalho está completo.'); }
    if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
    if (semArmazenamento) $('#aviso-storage').hidden = false;
    boasVindas();
    estadoSalvo(!semArmazenamento);
  }
  iniciar();
})();
