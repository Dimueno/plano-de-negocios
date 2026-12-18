/* Cálculos do plano financeiro (Seção 5 do plano) e verificações de coerência.
   Funções puras: recebem o plano e devolvem números. Sem acesso ao navegador. */
(function (root) {
  'use strict';
  var CFG = (typeof module !== 'undefined' && module.exports) ? require('./config.js') : root.PNConfig;

  function n(x) { return (typeof x === 'number' && isFinite(x)) ? x : 0; }
  function soma(arr, f) { var t = 0; (arr || []).forEach(function (a, i) { t += n(f(a, i)); }); return t; }
  function div(a, b) { return b ? a / b : 0; }

  function linhasItens(lista) {
    var linhas = (lista || []).map(function (i) { return n(i.qtd) * n(i.valor); });
    return { linhas: linhas, total: linhas.reduce(function (a, b) { return a + b; }, 0) };
  }

  // Prazo médio ponderado (média ponderada em dias) — passos 1 e 2 do capital de giro
  function prazoMedio(linhas) {
    var rows = linhas.map(function (l) { return n(l.pct) / 100 * n(l.dias); });
    return { linhas: rows, pctTotal: soma(linhas, function (l) { return l.pct; }), total: rows.reduce(function (a, b) { return a + b; }, 0) };
  }

  function custoUnitarioProduto(p) {
    var mats = (p.materiais || []).filter(function (m) { return n(m.qtd) * n(m.custo) > 0; });
    if (mats.length) return mats.reduce(function (t, m) { return t + n(m.qtd) * n(m.custo); }, 0);
    return n(p.custoManual);
  }

  // Resultado operacional mensal para um cenário (variações em %, aplicadas sobre o provável)
  function dre(base, v) {
    var dv = 1 + n(v.vendas) / 100, dc = 1 + n(v.custoVar) / 100, df = 1 + n(v.fixos) / 100;
    var receita = base.receita * dv;
    var cmv = base.cmv * dv * dc;
    var impostos = base.impostos * dv;
    var vendas = base.gastosVendas * dv;
    var custoVar = cmv + impostos + vendas;
    var margem = receita - custoVar;
    var fixos = base.custosFixos * df;
    return { receita: receita, cmv: cmv, impostos: impostos, gastosVendas: vendas, custoVariavel: custoVar, margem: margem, custosFixos: fixos, resultado: margem - fixos };
  }

  function calcular(p) {
    var s1 = p.s1, s5 = p.s5, R = {};
    var simples = s1.simples === 'sim';

    // 5.1 Investimentos fixos
    var maq = linhasItens(s5.maq), mov = linhasItens(s5.mov), vei = linhasItens(s5.vei);
    R.fixos = { maq: maq, mov: mov, vei: vei, total: maq.total + mov.total + vei.total };

    // 5.3 Pré-operacionais
    var po = s5.preop;
    R.preop = { total: n(po.legal) + n(po.obras) + n(po.divulg) + n(po.cursos) + n(po.outras) };

    // 5.5 Faturamento e 5.6/5.8 custos por produto
    var prods = s5.produtos.map(function (pr) {
      var custoUnit = custoUnitarioProduto(pr);
      var matLinhas = (pr.materiais || []).map(function (m) { return n(m.qtd) * n(m.custo); });
      return {
        faturamento: n(pr.qtd) * n(pr.preco), custoUnit: custoUnit, cmv: n(pr.qtd) * custoUnit,
        materiaisLinhas: matLinhas, usaMateriais: matLinhas.some(function (x) { return x > 0; })
      };
    });
    R.produtos = prods;
    R.receita = soma(prods, function (x) { return x.faturamento; });
    R.cmv = soma(prods, function (x) { return x.cmv; });

    // 5.7 Custos de comercialização
    var imposLinhas = {}, impTotal = 0;
    CFG.impostos.forEach(function (c) {
      var k = c[0];
      var ativo = !(simples && CFG.impostosForaDoSimples.indexOf(k) >= 0);
      var pct = ativo ? n(s5.imp[k]) : 0;
      imposLinhas[k] = { pct: pct, valor: R.receita * pct / 100, ativo: ativo };
      impTotal += imposLinhas[k].valor;
    });
    var vendLinhas = {}, vendTotal = 0;
    ['comissoes', 'propaganda', 'cartao'].forEach(function (k) {
      vendLinhas[k] = { pct: n(s5.vend[k]), valor: R.receita * n(s5.vend[k]) / 100 };
      vendTotal += vendLinhas[k].valor;
    });
    R.impostos = { linhas: imposLinhas, total: impTotal };
    R.vendas = { linhas: vendLinhas, total: vendTotal };

    // 5.9 Mão de obra
    var maoLinhas = s5.mao.map(function (m) {
      var sal = n(m.n) * n(m.salario);
      var enc = sal * n(m.enc) / 100;
      return { salarios: sal, encargos: enc, total: sal + enc };
    });
    R.mao = { linhas: maoLinhas, total: soma(maoLinhas, function (x) { return x.total; }), empregados: soma(s5.mao, function (m) { return m.n; }) };

    // 5.10 Depreciação
    var d = s5.deprec;
    function dep(valor, vida) { var anual = vida > 0 ? valor / vida : 0; return { valor: valor, vida: n(vida), anual: anual, mensal: anual / 12 }; }
    var depLinhas = {
      obras: dep(n(po.obras), d.obras), maq: dep(maq.total, d.maq), mov: dep(mov.total, d.mov),
      vei: dep(vei.total, d.vei), outros: dep(n(d.outrosValor), d.outros)
    };
    var depTotal = { valor: 0, anual: 0, mensal: 0 };
    Object.keys(depLinhas).forEach(function (k) { depTotal.valor += depLinhas[k].valor; depTotal.anual += depLinhas[k].anual; depTotal.mensal += depLinhas[k].mensal; });
    R.deprec = { linhas: depLinhas, total: depTotal };

    // 5.11 Custos fixos
    var cfSoma = soma(CFG.custosFixos, function (c) { return s5.cf[c[0]]; });
    R.custosFixos = { digitados: cfSoma, salarios: R.mao.total, depreciacao: depTotal.mensal, total: cfSoma + R.mao.total + depTotal.mensal };

    // 5.12 Demonstrativo de resultados (mensal)
    var base = { receita: R.receita, cmv: R.cmv, impostos: impTotal, gastosVendas: vendTotal, custosFixos: R.custosFixos.total };
    R.base = base;
    R.dre = dre(base, { vendas: 0, custoVar: 0, fixos: 0 });

    // 5.2 Capital de giro
    var est = linhasItens(s5.estoque);
    var pv = prazoMedio(s5.vendasPrazo), pc = prazoMedio(s5.comprasPrazo);
    var sub1 = pv.total + n(s5.diasEstoque);
    var necessidade = sub1 - pc.total;
    var custoMensal = R.custosFixos.total + R.dre.custoVariavel;
    var custoDiario = custoMensal / 30;
    var caixaMinimo = custoDiario * Math.max(necessidade, 0);
    R.giro = {
      estoque: est, prazoVendas: pv, prazoCompras: pc, diasEstoque: n(s5.diasEstoque),
      subtotal1: sub1, subtotal2: pc.total, necessidadeDias: necessidade,
      custoFixo: R.custosFixos.total, custoVariavel: R.dre.custoVariavel, custoTotal: custoMensal,
      custoDiario: custoDiario, caixaMinimo: caixaMinimo, total: est.total + caixaMinimo
    };

    // 5.4 Investimento total e fontes
    var inv = R.fixos.total + R.giro.total + R.preop.total;
    var f = s5.fontes, fontesTotal = n(f.proprios) + n(f.terceiros) + n(f.outros);
    R.investimento = {
      fixos: R.fixos.total, giro: R.giro.total, preop: R.preop.total, total: inv,
      pct: { fixos: div(R.fixos.total, inv) * 100, giro: div(R.giro.total, inv) * 100, preop: div(R.preop.total, inv) * 100 },
      fontesTotal: fontesTotal, diferenca: inv - fontesTotal,
      fontesPct: { proprios: div(n(f.proprios), inv) * 100, terceiros: div(n(f.terceiros), inv) * 100, outros: div(n(f.outros), inv) * 100 }
    };

    // 5.13 Indicadores de viabilidade
    var indMargem = div(R.dre.margem, R.receita);
    var peMensal = indMargem > 0 ? R.custosFixos.total / indMargem : 0;
    var lucroAnual = R.dre.resultado * 12;
    R.indicadores = {
      indiceMargem: indMargem,
      peMensal: peMensal, peAnual: peMensal * 12,
      margemSeguranca: R.receita > 0 && peMensal > 0 ? (R.receita - peMensal) / R.receita * 100 : 0,
      lucroAnual: lucroAnual,
      lucratividade: div(R.dre.resultado, R.receita) * 100,
      rentabilidadeAnual: div(lucroAnual, inv) * 100,
      retornoAnos: lucroAnual > 0 ? inv / lucroAnual : null,
      retornoMeses: lucroAnual > 0 ? inv / lucroAnual * 12 : null,
      receitaAnual: R.receita * 12
    };

    // 6 Cenários
    R.cenarios = {
      provavel: R.dre,
      pessimista: dre(base, p.s6.pess),
      otimista: dre(base, p.s6.otim)
    };

    // 1.8 Capital social
    var capTotal = soma(s1.socios, function (s) { return s.capital; });
    R.capital = { total: capTotal, pct: s1.socios.map(function (s) { return div(n(s.capital), capTotal) * 100; }) };

    return R;
  }

  // ---- CPF / CNPJ -------------------------------------------------------
  function soDigitos(s) { return String(s || '').replace(/\D/g, ''); }
  function cpfValido(v) {
    var c = soDigitos(v);
    if (c.length !== 11 || /^(\d)\1+$/.test(c)) return false;
    for (var t = 9; t < 11; t++) {
      var s = 0;
      for (var i = 0; i < t; i++) s += Number(c[i]) * (t + 1 - i);
      var d = (s * 10) % 11 % 10;
      if (d !== Number(c[t])) return false;
    }
    return true;
  }
  function cnpjValido(v) {
    var c = soDigitos(v);
    if (c.length !== 14 || /^(\d)\1+$/.test(c)) return false;
    function dv(len) {
      var pesos = len === 12 ? [5,4,3,2,9,8,7,6,5,4,3,2] : [6,5,4,3,2,9,8,7,6,5,4,3,2];
      var s = 0;
      for (var i = 0; i < len; i++) s += Number(c[i]) * pesos[i];
      var r = s % 11;
      return r < 2 ? 0 : 11 - r;
    }
    return dv(12) === Number(c[12]) && dv(13) === Number(c[13]);
  }
  function docValido(v) {
    var d = soDigitos(v);
    if (!d) return null;               // vazio: sem veredito
    if (d.length === 11) return cpfValido(d);
    if (d.length === 14) return cnpjValido(d);
    return false;
  }

  function emailValido(v) { return /^[^\s@]{1,64}@[^\s@]+\.[^\s@]{2,}$/.test(String(v || '').trim()) && String(v).length <= 120; }

  // ---- Avisos de coerência (critérios) -----------------------------------
  // nivel: 'erro' (inconsistência), 'aviso' (atenção), 'info'
  function avisos(p, R) {
    var out = [], s1 = p.s1, L = CFG.legal;
    function add(nivel, secao, texto) { out.push({ nivel: nivel, secao: secao, texto: texto }); }
    var forma = CFG.formasJuridicas.filter(function (f) { return f.id === s1.forma; })[0];
    var socios = s1.socios.filter(function (s) { return s.nome.trim(); }).length;
    var setores = s1.setores;

    if (!s1.empresa.nome.trim()) add('aviso', 's1', 'Informe o nome da empresa (1.3).');
    if (s1.empresa.doc && docValido(s1.empresa.doc) === false) add('aviso', 's1', 'O CNPJ/CPF informado em 1.3 não é válido.');
    if (!setores.length) add('aviso', 's1', 'Marque ao menos um setor de atividade (1.5).');
    if (!s1.forma) add('aviso', 's1', 'Escolha a forma jurídica (1.6).');
    if (!s1.simples) add('aviso', 's1', 'Informe se a empresa é optante pelo Simples (1.7).');

    if (forma) {
      if (forma.legado) add('aviso', 's1', 'A EIRELI foi extinta em 2021. Para um único titular com limitação de responsabilidade, use a SLU.');
      if (socios > forma.socios[1]) add('erro', 's1', forma.id + ' admite no máximo ' + forma.socios[1] + ' sócio(s)/titular(es), mas há ' + socios + ' cadastrados (1.2).');
      if (socios && socios < forma.socios[0]) add('erro', 's1', forma.id + ' exige no mínimo ' + forma.socios[0] + ' sócios, mas há ' + socios + ' cadastrados (1.2).');
      if (forma.id === 'MEI') {
        if (R.indicadores.receitaAnual > L.meiLimiteAnual) add('erro', 's5', 'Faturamento anual estimado (R$ ' + fmt(R.indicadores.receitaAnual) + ') acima do limite do MEI (R$ ' + fmt(L.meiLimiteAnual) + ').');
        if (R.mao.empregados > L.meiMaxEmpregados) add('erro', 's5', 'O MEI pode ter no máximo ' + L.meiMaxEmpregados + ' empregado (5.9).');
        if (s1.simples === 'nao') add('aviso', 's1', 'O MEI é enquadrado no Simples Nacional (SIMEI). Revise 1.7.');
        add('info', 's5', 'O MEI paga um valor fixo mensal (DAS), não um percentual do faturamento: lance-o em "Taxas diversas" (5.11).');
      }
    }
    if (s1.simples === 'sim' && R.indicadores.receitaAnual > L.eppMaxAnual) add('erro', 's5', 'Faturamento anual estimado acima do limite do Simples Nacional (R$ ' + fmt(L.eppMaxAnual) + ').');
    if (s1.simples === 'sim') add('info', 's5', 'Optante pelo Simples: IRPJ, PIS, COFINS e CSLL não são somados à parte (5.7).');
    if (setores.length && setores.indexOf('Serviços') < 0 && n(p.s5.imp.iss) > 0) add('aviso', 's5', 'ISS informado, mas o setor Serviços não foi marcado (5.7).');
    if (setores.length && setores.indexOf('Serviços') >= 0 && setores.length === 1 && n(p.s5.imp.icms) > 0) add('aviso', 's5', 'ICMS informado para atividade só de serviços (5.7). O ICMS vale para mercadorias e transporte intermunicipal/interestadual.');

    if (R.capital.total > 0) {
      var d = Math.abs(R.capital.pct.reduce(function (a, b) { return a + b; }, 0) - 100);
      if (d > 0.01) add('aviso', 's1', 'As participações do capital social (1.8) não somam 100%.');
    }
    if (R.receita <= 0) add('aviso', 's5', 'Nenhum faturamento estimado (5.5).');
    if (R.investimento.total > 0 && Math.abs(R.investimento.diferenca) > 0.5) {
      add(R.investimento.diferenca > 0 ? 'erro' : 'aviso', 's5',
        R.investimento.diferenca > 0
          ? 'As fontes de recursos cobrem R$ ' + fmt(R.investimento.fontesTotal) + ' do investimento total de R$ ' + fmt(R.investimento.total) + ': faltam R$ ' + fmt(R.investimento.diferenca) + ' (5.4).'
          : 'As fontes de recursos (R$ ' + fmt(R.investimento.fontesTotal) + ') superam o investimento total (R$ ' + fmt(R.investimento.total) + ') em R$ ' + fmt(-R.investimento.diferenca) + ' (5.4).');
    }
    ['vendasPrazo', 'comprasPrazo'].forEach(function (k) {
      var t = soma(p.s5[k], function (l) { return l.pct; });
      if (t > 0 && Math.abs(t - 100) > 0.01) add('aviso', 's5', 'Os percentuais de prazo de ' + (k === 'vendasPrazo' ? 'vendas' : 'compras') + ' somam ' + fmt(t) + '%, e não 100% (5.2).');
    });
    if (R.giro.necessidadeDias < 0) add('info', 's5', 'Necessidade líquida de capital de giro negativa: as vendas entram no caixa antes dos pagamentos. O caixa mínimo foi considerado zero.');
    if (R.receita > 0 && R.dre.resultado < 0) add('erro', 's5', 'Resultado operacional negativo (prejuízo de R$ ' + fmt(-R.dre.resultado) + ' por mês). Revise preços, custos ou volume (5.12).');
    if (R.receita > 0 && R.dre.margem <= 0) add('erro', 's5', 'Margem de contribuição não positiva: o ponto de equilíbrio não existe (5.13.1).');
    if (R.indicadores.retornoAnos !== null && R.indicadores.retornoAnos > 5) add('aviso', 's5', 'Prazo de retorno do investimento acima de 5 anos (5.13.4).');
    if (R.cenarios.pessimista.resultado < 0 && R.dre.resultado >= 0) {
      if (preenchido(p.s6.acoes)) add('info', 's6', 'No cenário pessimista há prejuízo de R$ ' + fmt(-R.cenarios.pessimista.resultado) + ' por mês. Confira se as ações corretivas descritas em 6 são suficientes.');
      else add('aviso', 's6', 'No cenário pessimista o negócio dá prejuízo (R$ ' + fmt(-R.cenarios.pessimista.resultado) + ' por mês): descreva as ações corretivas (6).');
    }
    if (p.s5.produtos.some(function (pr) { return n(pr.qtd) > 0 && n(pr.preco) > 0 && custoUnitarioProduto(pr) > n(pr.preco); })) add('aviso', 's5', 'Há produto com custo unitário maior que o preço de venda (5.5/5.6).');
    return out;
  }

  function fmt(v) { return n(v).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }

  // ---- Progresso por seção ---------------------------------------------
  function preenchido(s) { return typeof s === 'string' ? s.trim().length > 0 : false; }
  function progresso(p, R) {
    var s1 = p.s1, s2 = p.s2, s3 = p.s3, s4 = p.s4, s5 = p.s5;
    function pct(arr) { return Math.round(arr.filter(Boolean).length / arr.length * 100); }
    return {
      s1: pct([preenchido(s1.resumo), s1.socios.some(function (s) { return preenchido(s.nome); }), preenchido(s1.empresa.nome), preenchido(s1.missao), s1.setores.length > 0, !!s1.forma, !!s1.simples, preenchido(s1.fonte)]),
      s2: pct([preenchido(s2.publico), preenchido(s2.comportamento), preenchido(s2.abrangencia), s2.concorrentes.some(function (c) { return preenchido(c.nome) && c.nome !== 'Sua empresa'; }), preenchido(s2.conclusoes), s2.fornecedores.some(function (f) { return preenchido(f.nome); })]),
      s3: pct([preenchido(s3.produtos), preenchido(s3.preco), preenchido(s3.promocao), preenchido(s3.comercializacao), preenchido(s3.local.cidade), preenchido(s3.justificativa)]),
      s4: pct([preenchido(s4.layoutDesc) || !!s4.layoutImg, preenchido(s4.capMax), preenchido(s4.volInicial), preenchido(s4.processos), s4.pessoal.some(function (x) { return preenchido(x.cargo); })]),
      s5: pct([R.receita > 0, R.investimento.total > 0, R.custosFixos.total > 0, R.cmv > 0 || R.impostos.total > 0, R.giro.prazoVendas.pctTotal > 0, Math.abs(R.investimento.diferenca) <= 0.5 && R.investimento.total > 0]),
      s6: pct([R.receita > 0, preenchido(p.s6.acoes)]),
      s7: pct([preenchido(p.s7.forcas), preenchido(p.s7.oportunidades), preenchido(p.s7.fraquezas), preenchido(p.s7.ameacas)]),
      s8: pct([preenchido(p.s8.avaliacao)]),
      s9: pct([Object.keys(p.s9.roteiro).some(function (k) { return p.s9.roteiro[k].some(function (l) { return preenchido(l.oque); }); })])
    };
  }

  var api = { calcular: calcular, avisos: avisos, progresso: progresso, emailValido: emailValido, cpfValido: cpfValido, cnpjValido: cnpjValido, docValido: docValido, dre: dre, custoUnitarioProduto: custoUnitarioProduto };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.PNCalc = api;
})(typeof self !== 'undefined' ? self : this);
