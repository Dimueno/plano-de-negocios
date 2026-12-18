/* Modelo de dados do plano e normalização de planos importados. */
(function (root) {
  'use strict';
  var CFG = (typeof module !== 'undefined' && module.exports) ? require('./config.js') : root.PNConfig;

  var MAX_LINHAS = 60;

  function socio() { return { nome: '', endereco: '', cidade: '', uf: '', tel1: '', tel2: '', perfil: '', atribuicoes: '', capital: 0 }; }
  function conc(nome) { return { nome: nome || '', qualidade: '', preco: '', pagamento: '', localizacao: '', atendimento: '', servicos: '', garantias: '' }; }
  function forn() { return { descricao: '', nome: '', preco: '', pagamento: '', prazo: '', localizacao: '' }; }
  function item() { return { desc: '', qtd: 0, valor: 0 }; }
  function material() { return { desc: '', qtd: 0, custo: 0 }; }
  function produto() { return { nome: '', qtd: 0, preco: 0, custoManual: 0, materiais: [] }; }
  function roteiroLinha() { return { oque: '', onde: '', como: '', quando: '', quem: '' }; }

  function planoNovo(nome) {
    var roteiro = {};
    for (var i = 1; i <= 8; i++) roteiro['s' + i] = [roteiroLinha()];
    var cf = {};
    CFG.custosFixos.forEach(function (c) { cf[c[0]] = 0; });
    var imp = {};
    CFG.impostos.forEach(function (c) { imp[c[0]] = 0; });
    var v = CFG.vidaUtil;
    return {
      versao: 1,
      nome: nome || 'Novo plano de negócio',
      criado: Date.now(),
      atualizado: Date.now(),
      s1: { resumo: '', socios: [socio()], empresa: { nome: '', doc: '' }, missao: '', setores: [], setorOutro: '', forma: '', formaOutra: '', simples: '', fonte: '' },
      s2: { publico: '', comportamento: '', abrangencia: '', concorrentes: [conc('Sua empresa'), conc(''), conc('')], conclusoes: '', fornecedores: [forn(), forn(), forn()] },
      s3: { produtos: '', preco: '', promocao: '', comercializacao: '', local: { endereco: '', bairro: '', cidade: '', uf: '', fone1: '', fone2: '' }, justificativa: '' },
      s4: { layoutDesc: '', layoutImg: '', capMax: '', volInicial: '', processos: '', pessoal: [{ cargo: '', qualif: '' }] },
      s5: {
        maq: [item()], mov: [item()], vei: [item()], estoque: [item()],
        vendasPrazo: [{ pct: 0, dias: 0 }, { pct: 0, dias: 30 }, { pct: 0, dias: 60 }, { pct: 0, dias: 90 }, { pct: 0, dias: 120 }],
        comprasPrazo: [{ pct: 0, dias: 0 }, { pct: 0, dias: 30 }, { pct: 0, dias: 60 }, { pct: 0, dias: 90 }, { pct: 0, dias: 120 }],
        diasEstoque: 0,
        preop: { legal: 0, obras: 0, divulg: 0, cursos: 0, outras: 0 },
        fontes: { proprios: 0, terceiros: 0, outros: 0 },
        produtos: [produto()],
        imp: imp,
        vend: { comissoes: 0, propaganda: 0, cartao: 0 },
        mao: [{ funcao: '', n: 0, salario: 0, enc: 0 }],
        deprec: { obras: v.obras, maq: v.maq, mov: v.mov, vei: v.vei, outros: v.outros, outrosValor: 0 },
        cf: cf
      },
      s6: { pess: { vendas: -20, custoVar: 5, fixos: 5 }, otim: { vendas: 20, custoVar: -3, fixos: 0 }, acoes: '' },
      s7: { forcas: '', oportunidades: '', fraquezas: '', ameacas: '' },
      s8: { avaliacao: '', taxaRef: 0 },
      s9: { roteiro: roteiro },
      contato: { nome: '', telefone: '', email: '', aceite: 0 }
    };
  }

  // Mescla `src` (importado) sobre `base` (modelo padrão), garantindo tipos e tamanhos.
  function mesclar(base, src) {
    if (Array.isArray(base)) {
      if (!Array.isArray(src)) return base;
      var molde = base[0];
      return src.slice(0, MAX_LINHAS).map(function (el) {
        return (molde !== undefined && typeof molde === 'object') ? mesclar(clone(molde), el) : (typeof el === typeof molde ? el : molde);
      });
    }
    if (base && typeof base === 'object') {
      var out = {};
      var s = (src && typeof src === 'object' && !Array.isArray(src)) ? src : {};
      Object.keys(base).forEach(function (k) { out[k] = mesclar(base[k], s[k]); });
      return out;
    }
    if (typeof base === 'number') return (typeof src === 'number' && isFinite(src)) ? src : base;
    if (typeof base === 'string') return typeof src === 'string' ? src.slice(0, 20000) : base;
    return src === undefined ? base : src;
  }

  function clone(o) { return JSON.parse(JSON.stringify(o)); }

  function normalizar(src) {
    var p = mesclar(planoNovo(), src);
    // arrays de forma livre que o molde não cobre bem
    var s1 = (src && src.s1) || {};
    p.s1.setores = Array.isArray(s1.setores) ? s1.setores.filter(function (x) { return CFG.setores.indexOf(x) >= 0; }) : [];
    if (!Array.isArray(p.s1.socios) || !p.s1.socios.length) p.s1.socios = [socio()];
    ['maq', 'mov', 'vei', 'estoque'].forEach(function (k) { if (!p.s5[k].length) p.s5[k] = [item()]; });
    if (!p.s5.produtos.length) p.s5.produtos = [produto()];
    p.s5.produtos.forEach(function (pr, i) {
      var orig = (src && src.s5 && src.s5.produtos && src.s5.produtos[i] && src.s5.produtos[i].materiais) || [];
      pr.materiais = mesclar([material()], orig);
    });
    if (!p.s5.mao.length) p.s5.mao = [{ funcao: '', n: 0, salario: 0, enc: 0 }];
    if (!p.s4.pessoal.length) p.s4.pessoal = [{ cargo: '', qualif: '' }];
    if (typeof p.s4.layoutImg !== 'string' || p.s4.layoutImg.indexOf('data:image/') !== 0) p.s4.layoutImg = '';
    // prazos: sempre 5 linhas
    ['vendasPrazo', 'comprasPrazo'].forEach(function (k) {
      var base = planoNovo().s5[k];
      var got = p.s5[k];
      p.s5[k] = base.map(function (b, i) { return got[i] ? got[i] : b; });
    });
    p.s5.vendasPrazo[0].dias = 0; p.s5.comprasPrazo[0].dias = 0;
    p.s9.roteiro = mesclarRoteiro(src && src.s9 && src.s9.roteiro);
    p.criado = (src && typeof src.criado === 'number') ? src.criado : Date.now();
    p.atualizado = (src && typeof src.atualizado === 'number') ? src.atualizado : Date.now();
    return p;
  }

  function mesclarRoteiro(src) {
    var out = {};
    for (var i = 1; i <= 8; i++) {
      var k = 's' + i;
      var arr = src && Array.isArray(src[k]) ? src[k] : [];
      out[k] = arr.length ? mesclar([roteiroLinha()], arr) : [roteiroLinha()];
    }
    return out;
  }

  var api = {
    planoNovo: planoNovo, normalizar: normalizar, clone: clone,
    novoSocio: socio, novaConc: conc, novoForn: forn, novoItem: item, novoMaterial: material,
    novoProduto: produto, novaLinhaRoteiro: roteiroLinha, MAX_LINHAS: MAX_LINHAS
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.PNModelo = api;
})(typeof self !== 'undefined' ? self : this);
