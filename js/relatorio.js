/* Relatório final do plano de negócio (visualização e impressão/PDF). */
(function (root) {
  'use strict';
  const U = root.PNUtil, CFG = root.PNConfig;
  const e = U.esc;

  const txt = (s) => {
    s = String(s || '').trim();
    if (!s) return '<p class="vazio">Não informado.</p>';
    return s.split(/\n{2,}/).map((par) => `<p>${e(par).replace(/\n/g, '<br>')}</p>`).join('');
  };
  const par = (rot, s) => `<div class="rel-bloco"><h4>${e(rot)}</h4>${txt(s)}</div>`;
  const lista = (s) => {
    const itens = String(s || '').split('\n').map((x) => x.trim()).filter(Boolean);
    return itens.length ? `<ul>${itens.map((x) => `<li>${e(x)}</li>`).join('')}</ul>` : '<p class="vazio">Não informado.</p>';
  };
  function tab(cabecalho, linhas, opt) {
    opt = opt || {};
    if (!linhas.length) return '';
    return `<table class="rel-tab"><thead><tr>${cabecalho.map((c, i) => `<th class="${opt.num && opt.num.indexOf(i) >= 0 ? 'num' : ''}">${e(c)}</th>`).join('')}</tr></thead><tbody>${linhas.map((l) => `<tr class="${l.forte ? 'forte' : ''}">${l.c.map((c, i) => `<td class="${opt.num && opt.num.indexOf(i) >= 0 ? 'num' : ''}">${c === '' || c === null || c === undefined ? '—' : e(c)}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
  }
  const R$ = U.brl, P = U.pct;

  function gerar(p, R, avisos, prog) {
    const s1 = p.s1, s2 = p.s2, s3 = p.s3, s4 = p.s4, s5 = p.s5;
    const nomeEmpresa = s1.empresa.nome.trim() || p.nome;
    const donos = s1.socios.map((s) => s.nome.trim()).filter(Boolean);
    const forma = (CFG.formasJuridicas.filter((f) => f.id === s1.forma)[0] || {}).nome || (s1.forma === 'OUTRA' ? s1.formaOutra : '');
    const setores = s1.setores.map((x) => (x === 'Outros' && s1.setorOutro ? 'Outros: ' + s1.setorOutro : x)).join(', ');
    const ind = R.indicadores;

    let h = `<article class="rel">
      <section class="rel-capa">
        <p class="rel-sup">PLANO DE NEGÓCIO</p>
        <h1>${e(nomeEmpresa)}</h1>
        ${donos.length ? `<p class="rel-donos">${e(donos.join(' · '))}</p>` : ''}
        ${p.contato && p.contato.nome ? `<p class="rel-resp">Elaborado por <strong>${e(p.contato.nome)}</strong><br>${[p.contato.email, p.contato.telefone].filter(Boolean).map(e).join(' · ')}</p>` : ''}
        <p class="rel-data">Emitido em ${new Date().toLocaleDateString('pt-BR')}</p>
        <p class="rel-met">Elaborado com a ferramenta Plano de Negócio — passo a passo.</p>
      </section>
      <section class="rel-sec">
        <h2>Sumário</h2>
        <ol class="rel-sumario">${CFG.secoes.slice(0, 8).map((s) => `<li>${e(s.titulo)}</li>`).join('')}<li>Conclusão e pontos de atenção</li></ol>
        <h3>Resultados em destaque</h3>
        ${tab(['Indicador', 'Valor'], [
          { c: ['Investimento total', R$(R.investimento.total)] }, { c: ['Faturamento mensal estimado', R$(R.receita)] },
          { c: ['Resultado operacional mensal', R$(R.dre.resultado)] }, { c: ['Ponto de equilíbrio (mensal)', ind.peMensal ? R$(ind.peMensal) : '—'] },
          { c: ['Lucratividade', P(ind.lucratividade)] }, { c: ['Rentabilidade (ao ano)', P(ind.rentabilidadeAnual)] },
          { c: ['Prazo de retorno do investimento', ind.retornoAnos === null ? 'Não há retorno com o resultado atual' : `${U.num2(ind.retornoAnos)} anos (${U.num1(ind.retornoMeses)} meses)`] }
        ], { num: [1] })}
      </section>`;

    // 1
    h += `<section class="rel-sec"><h2>1. Sumário Executivo</h2>
      ${par('1.1 Resumo dos principais pontos do plano', s1.resumo)}
      <div class="rel-bloco"><h4>1.2 Dados dos empreendedores, experiência profissional e atribuições</h4>
      ${s1.socios.map((s, i) => `<div class="rel-socio"><strong>${e(s.nome || 'Sócio ' + (i + 1))}</strong>
        <p class="peq">${[s.endereco, s.cidade && (s.cidade + (s.uf ? '/' + s.uf : '')), s.tel1, s.tel2].filter(Boolean).map(e).join(' · ') || '—'}</p>
        ${s.perfil ? `<p><em>Perfil:</em> ${e(s.perfil)}</p>` : ''}${s.atribuicoes ? `<p><em>Atribuições:</em> ${e(s.atribuicoes)}</p>` : ''}</div>`).join('')}</div>
      <div class="rel-bloco"><h4>1.3 Dados do empreendimento</h4>${tab(['Nome da empresa', 'CNPJ/CPF'], [{ c: [s1.empresa.nome, s1.empresa.doc] }])}</div>
      ${par('1.4 Missão da empresa', s1.missao)}
      <div class="rel-bloco"><h4>1.5 Setores de atividades</h4><p>${e(setores) || '<span class="vazio">Não informado.</span>'}</p></div>
      <div class="rel-bloco"><h4>1.6 Forma jurídica</h4><p>${e(forma) || '<span class="vazio">Não informado.</span>'}</p></div>
      <div class="rel-bloco"><h4>1.7 Enquadramento tributário</h4><p>Optante pelo Simples: ${s1.simples === 'sim' ? 'Sim' : s1.simples === 'nao' ? 'Não' : '—'}</p></div>
      <div class="rel-bloco"><h4>1.8 Capital social</h4>${tab(['Sócio', 'Valor (R$)', '% de participação'],
        s1.socios.map((s, i) => ({ c: [s.nome || 'Sócio ' + (i + 1), R$(s.capital), P(R.capital.pct[i])] })).concat([{ forte: 1, c: ['Total', R$(R.capital.total), R.capital.total ? '100,00%' : '—'] }]), { num: [1, 2] })}</div>
      ${par('1.9 Fonte de recursos', s1.fonte)}
    </section>`;

    // 2
    h += `<section class="rel-sec"><h2>2. Análise de Mercado</h2>
      <h3>2.1 Estudo dos clientes</h3>${par('Público-alvo', s2.publico)}${par('Comportamento dos clientes', s2.comportamento)}${par('Área de abrangência', s2.abrangencia)}
      <h3>2.2 Estudo dos concorrentes</h3>
      ${tab(['', 'Qualidade', 'Preço', 'Pagamento', 'Localização', 'Atendimento', 'Serviços', 'Garantias'],
        s2.concorrentes.filter((c, i) => i === 0 || c.nome.trim() || c.qualidade || c.preco).map((c, i) => ({ c: [i === 0 ? 'Sua empresa' : c.nome || 'Concorrente ' + i, c.qualidade, c.preco, c.pagamento, c.localizacao, c.atendimento, c.servicos, c.garantias] })))}
      ${par('Conclusões', s2.conclusoes)}
      <h3>2.3 Estudo dos fornecedores</h3>
      ${tab(['Itens a adquirir', 'Fornecedor', 'Preço', 'Pagamento', 'Prazo de entrega', 'Localização'], s2.fornecedores.filter((f) => f.descricao || f.nome).map((f) => ({ c: [f.descricao, f.nome, f.preco, f.pagamento, f.prazo, f.localizacao] }))) || '<p class="vazio">Não informado.</p>'}
    </section>`;

    // 3
    const L = s3.local;
    h += `<section class="rel-sec"><h2>3. Plano de Marketing</h2>
      ${par('3.1 Principais produtos e serviços', s3.produtos)}${par('3.2 Preço', s3.preco)}${par('3.3 Estratégias promocionais', s3.promocao)}${par('3.4 Estrutura de comercialização', s3.comercializacao)}
      <div class="rel-bloco"><h4>3.5 Localização do negócio</h4><p>${[L.endereco, L.bairro, L.cidade && (L.cidade + (L.uf ? '/' + L.uf : '')), L.fone1, L.fone2].filter(Boolean).map(e).join(' · ') || '<span class="vazio">Não informado.</span>'}</p>${s3.justificativa ? `<p>${e(s3.justificativa)}</p>` : ''}</div>
    </section>`;

    // 4
    h += `<section class="rel-sec"><h2>4. Plano Operacional</h2>
      <div class="rel-bloco"><h4>4.1 Layout ou arranjo físico</h4>${txt(s4.layoutDesc)}${s4.layoutImg ? `<img class="rel-img" src="${e(s4.layoutImg)}" alt="Layout do negócio">` : ''}</div>
      ${par('4.2 Capacidade máxima de produção/serviços e comercialização', s4.capMax)}${par('Volume inicial de produção/serviços e comercialização', s4.volInicial)}
      ${par('4.3 Processos operacionais', s4.processos)}
      <div class="rel-bloco"><h4>4.4 Necessidade de pessoal</h4>${tab(['Cargo/função', 'Qualificações necessárias'], s4.pessoal.filter((x) => x.cargo || x.qualif).map((x) => ({ c: [x.cargo, x.qualif] }))) || '<p class="vazio">Não informado.</p>'}</div>
    </section>`;

    // 5
    const itens = (arr, linhas, total) => tab(['Descrição', 'Qtde.', 'Valor unitário', 'Total'], arr.map((x, i) => ({ c: [x.desc, U.num0(x.qtd), R$(x.valor), R$(linhas[i])] })).filter((l, i) => arr[i].desc || arr[i].qtd || arr[i].valor).concat([{ forte: 1, c: ['Subtotal', '', '', R$(total)] }]), { num: [1, 2, 3] });
    const prazos = (arr, o) => tab(['Prazo', '%', 'Dias', 'Média ponderada'], arr.map((x, i) => ({ c: [['À vista', 'A prazo (1)', 'A prazo (2)', 'A prazo (3)', 'A prazo (4)'][i], P(x.pct), String(x.dias), U.num2(o.linhas[i])] })).filter((l, i) => arr[i].pct > 0).concat([{ forte: 1, c: ['Prazo médio total', P(o.pctTotal), '', U.num1(o.total) + ' dias'] }]), { num: [1, 2, 3] });
    const g = R.giro, inv = R.investimento;
    h += `<section class="rel-sec"><h2>5. Plano Financeiro</h2>
      <h3>5.1 Investimentos fixos</h3>
      <h4>A — Máquinas e equipamentos</h4>${itens(s5.maq, R.fixos.maq.linhas, R.fixos.maq.total)}
      <h4>B — Móveis e utensílios</h4>${itens(s5.mov, R.fixos.mov.linhas, R.fixos.mov.total)}
      <h4>C — Veículos</h4>${itens(s5.vei, R.fixos.vei.linhas, R.fixos.vei.total)}
      <p class="rel-total">Total dos investimentos fixos: ${R$(R.fixos.total)}</p>
      <h3>5.2 Capital de giro</h3>
      <h4>A — Estoque inicial</h4>${itens(s5.estoque, g.estoque.linhas, g.estoque.total)}
      <h4>B — Caixa mínimo</h4>
      <p class="peq"><strong>Prazo médio de vendas</strong></p>${prazos(s5.vendasPrazo, g.prazoVendas)}
      <p class="peq"><strong>Prazo médio de compras</strong></p>${prazos(s5.comprasPrazo, g.prazoCompras)}
      ${tab(['Necessidade líquida de capital de giro', 'Dias'], [
        { c: ['1. Contas a receber (prazo médio de vendas)', U.num1(g.prazoVendas.total)] }, { c: ['2. Estoques (necessidade média)', U.num1(g.diasEstoque)] },
        { forte: 1, c: ['Subtotal 1', U.num1(g.subtotal1)] }, { c: ['3. Fornecedores (prazo médio de compras)', U.num1(g.subtotal2)] },
        { forte: 1, c: ['Necessidade líquida de capital de giro (em dias)', U.num1(g.necessidadeDias)] }], { num: [1] })}
      ${tab(['Caixa mínimo', 'R$'], [
        { c: ['1. Custo fixo mensal (5.11)', R$(g.custoFixo)] }, { c: ['2. Custo variável mensal (5.12)', R$(g.custoVariavel)] },
        { c: ['3. Custo total da empresa', R$(g.custoTotal)] }, { c: ['4. Custo total diário (÷ 30)', R$(g.custoDiario)] },
        { forte: 1, c: ['Total de B — Caixa mínimo (4 × dias de necessidade)', R$(g.caixaMinimo)] }], { num: [1] })}
      ${tab(['Capital de giro (resumo)', 'R$'], [{ c: ['A — Estoque inicial', R$(g.estoque.total)] }, { c: ['B — Caixa mínimo', R$(g.caixaMinimo)] }, { forte: 1, c: ['Total do capital de giro', R$(g.total)] }], { num: [1] })}
      <h3>5.3 Investimentos pré-operacionais</h3>
      ${tab(['Descrição', 'R$'], [{ c: ['Despesas de legalização', R$(s5.preop.legal)] }, { c: ['Obras civis e/ou reformas', R$(s5.preop.obras)] }, { c: ['Divulgação', R$(s5.preop.divulg)] }, { c: ['Cursos e treinamentos', R$(s5.preop.cursos)] }, { c: ['Outras despesas', R$(s5.preop.outras)] }, { forte: 1, c: ['Total', R$(R.preop.total)] }], { num: [1] })}
      <h3>5.4 Investimento total</h3>
      ${tab(['Descrição dos investimentos', 'Valor (R$)', '%'], [
        { c: ['1. Investimentos fixos', R$(inv.fixos), P(inv.pct.fixos)] }, { c: ['2. Capital de giro', R$(inv.giro), P(inv.pct.giro)] }, { c: ['3. Investimentos pré-operacionais', R$(inv.preop), P(inv.pct.preop)] },
        { forte: 1, c: ['Total', R$(inv.total), inv.total ? '100,00%' : '—'] }], { num: [1, 2] })}
      ${tab(['Fontes de recursos', 'Valor (R$)', '%'], [
        { c: ['1. Recursos próprios', R$(s5.fontes.proprios), P(inv.fontesPct.proprios)] }, { c: ['2. Recursos de terceiros', R$(s5.fontes.terceiros), P(inv.fontesPct.terceiros)] }, { c: ['3. Outros', R$(s5.fontes.outros), P(inv.fontesPct.outros)] },
        { forte: 1, c: ['Total', R$(inv.fontesTotal), inv.total ? P(inv.fontesTotal / inv.total * 100) : '—'] }], { num: [1, 2] })}
      <h3>5.5 Estimativa do faturamento mensal</h3>
      ${tab(['Produto/serviço', 'Quantidade', 'Preço unitário', 'Faturamento'], s5.produtos.map((x, i) => ({ c: [x.nome || 'Item ' + (i + 1), U.num0(x.qtd), R$(x.preco), R$(R.produtos[i].faturamento)] })).filter((l, i) => s5.produtos[i].nome || s5.produtos[i].qtd).concat([{ forte: 1, c: ['Total', '', '', R$(R.receita)] }]), { num: [1, 2, 3] })}`;

    const comMat = s5.produtos.map((x, i) => ({ x: x, i: i })).filter((o) => R.produtos[o.i].usaMateriais);
    if (comMat.length) {
      h += `<h3>5.6 Custo unitário de materiais</h3>` + comMat.map((o) => `<h4>${e(o.x.nome || 'Produto ' + (o.i + 1))}</h4>` +
        tab(['Material/insumo', 'Quantidade', 'Custo unitário', 'Total'], o.x.materiais.map((m, j) => ({ c: [m.desc, U.num2(m.qtd), R$(m.custo), R$(R.produtos[o.i].materiaisLinhas[j])] })).filter((l, j) => o.x.materiais[j].desc || o.x.materiais[j].qtd).concat([{ forte: 1, c: ['Total por unidade', '', '', R$(R.produtos[o.i].custoUnit)] }]), { num: [1, 2, 3] })).join('');
    }

    const ativos = CFG.impostos.filter((c) => R.impostos.linhas[c[0]].ativo && R.impostos.linhas[c[0]].pct > 0);
    const vend = [['comissoes', 'Comissões'], ['propaganda', 'Propaganda'], ['cartao', 'Taxa de administração do cartão']].filter((c) => R.vendas.linhas[c[0]].pct > 0);
    h += `<h3>5.7 Custos de comercialização</h3>
      ${tab(['Descrição', '%', 'Custo total (R$)'], ativos.map((c) => ({ c: [c[1].split(' - ')[0], P(R.impostos.linhas[c[0]].pct), R$(R.impostos.linhas[c[0]].valor)] })).concat([{ forte: 1, c: ['Subtotal 1 — Impostos', '', R$(R.impostos.total)] }])
        .concat(vend.map((c) => ({ c: [c[1], P(R.vendas.linhas[c[0]].pct), R$(R.vendas.linhas[c[0]].valor)] }))).concat([{ forte: 1, c: ['Subtotal 2 — Gastos com vendas', '', R$(R.vendas.total)] }, { forte: 1, c: ['TOTAL', '', R$(R.impostos.total + R.vendas.total)] }]), { num: [1, 2] })}
      <h3>5.8 Custo dos materiais diretos / mercadorias vendidas</h3>
      ${tab(['Produto/serviço', 'Vendas (un.)', 'Custo unitário', 'CMD/CMV'], s5.produtos.map((x, i) => ({ c: [x.nome || 'Item ' + (i + 1), U.num0(x.qtd), R$(R.produtos[i].custoUnit), R$(R.produtos[i].cmv)] })).filter((l, i) => s5.produtos[i].nome || s5.produtos[i].qtd).concat([{ forte: 1, c: ['TOTAL', '', '', R$(R.cmv)] }]), { num: [1, 2, 3] })}
      <h3>5.9 Custos com mão de obra</h3>
      ${tab(['Função', 'Nº empregados', 'Salário mensal', 'Encargos', 'Total'], s5.mao.map((m, i) => ({ c: [m.funcao, U.num0(m.n), R$(m.salario), P(m.enc), R$(R.mao.linhas[i].total)] })).filter((l, i) => s5.mao[i].funcao || s5.mao[i].n).concat([{ forte: 1, c: ['Total', '', '', '', R$(R.mao.total)] }]), { num: [1, 2, 3, 4] })}
      <h3>5.10 Depreciação</h3>
      ${tab(['Ativos fixos', 'Valor do bem', 'Vida útil (anos)', 'Anual', 'Mensal'], [['obras', 'Obras civis/reformas'], ['maq', 'Máquinas e equipamentos'], ['mov', 'Móveis e utensílios'], ['vei', 'Veículos'], ['outros', 'Outros']].map((c) => { const d = R.deprec.linhas[c[0]]; return { c: [c[1], R$(d.valor), String(d.vida), R$(d.anual), R$(d.mensal)] }; }).concat([{ forte: 1, c: ['Total', R$(R.deprec.total.valor), '', R$(R.deprec.total.anual), R$(R.deprec.total.mensal)] }]), { num: [1, 2, 3, 4] })}
      <h3>5.11 Custos fixos operacionais mensais</h3>
      ${tab(['Descrição', 'Custo mensal (R$)'], CFG.custosFixos.filter((c) => s5.cf[c[0]] > 0).map((c) => ({ c: [c[1], R$(s5.cf[c[0]])] })).concat([{ c: ['Salários + encargos (5.9)', R$(R.custosFixos.salarios)] }, { c: ['Depreciação (5.10)', R$(R.custosFixos.depreciacao)] }, { forte: 1, c: ['Total', R$(R.custosFixos.total)] }]), { num: [1] })}
      <h3>5.12 Demonstrativo de resultados (mensal)</h3>
      ${tab(['Descrição', 'R$', '%'], [
        ['1. Receita total com vendas', 'receita', 1], ['(−) Custos com materiais diretos e/ou CMV', 'cmv'], ['(−) Impostos sobre vendas', 'impostos'], ['(−) Gastos com vendas', 'gastosVendas'],
        ['2. Custos variáveis totais', 'custoVariavel', 1], ['3. Margem de contribuição (1 − 2)', 'margem', 1], ['4. (−) Custos fixos totais', 'custosFixos'], ['5. Resultado operacional — lucro/prejuízo (3 − 4)', 'resultado', 1]
      ].map((c) => ({ forte: c[2], c: [c[0], R$(R.dre[c[1]]), R.dre.receita ? P(R.dre[c[1]] / R.dre.receita * 100) : '—'] })), { num: [1, 2] })}
      <h3>5.13 Indicadores de viabilidade</h3>
      ${tab(['Indicador', 'Resultado', 'Como se calcula'], [
        { c: ['Ponto de equilíbrio', ind.peMensal ? `${R$(ind.peMensal)} por mês (${R$(ind.peAnual)} por ano)` : 'Não há (margem de contribuição não positiva)', 'Custo fixo ÷ índice da margem de contribuição'] },
        { c: ['Margem de segurança', ind.peMensal ? P(ind.margemSeguranca) : '—', '(Receita − ponto de equilíbrio) ÷ receita'] },
        { c: ['Lucratividade', P(ind.lucratividade), 'Lucro líquido ÷ receita total × 100'] },
        { c: ['Rentabilidade', P(ind.rentabilidadeAnual) + ' ao ano', 'Lucro líquido anual ÷ investimento total × 100'] },
        { c: ['Prazo de retorno do investimento', ind.retornoAnos === null ? 'Sem retorno com o resultado atual' : `${U.num2(ind.retornoAnos)} anos (${U.num1(ind.retornoMeses)} meses)`, 'Investimento total ÷ lucro líquido anual'] }
      ])}
    </section>`;

    // 6
    const cenLinha = (rot, o, forte) => ({ forte: forte, c: [rot].concat(['provavel', 'pessimista', 'otimista'].map((k) => R$(R.cenarios[k][o]))) });
    h += `<section class="rel-sec"><h2>6. Construção de Cenários</h2>
      <p class="peq">Variações sobre o cenário provável — pessimista: vendas ${P(p.s6.pess.vendas)}, custo dos materiais ${P(p.s6.pess.custoVar)}, custos fixos ${P(p.s6.pess.fixos)}; otimista: vendas ${P(p.s6.otim.vendas)}, custo dos materiais ${P(p.s6.otim.custoVar)}, custos fixos ${P(p.s6.otim.fixos)}.</p>
      ${tab(['Descrição', 'Provável', 'Pessimista', 'Otimista'], [cenLinha('1. Receita total com vendas', 'receita', 1), cenLinha('(−) Custos com materiais/CMV', 'cmv'), cenLinha('(−) Impostos sobre vendas', 'impostos'), cenLinha('(−) Gastos com vendas', 'gastosVendas'), cenLinha('2. Custos variáveis totais', 'custoVariavel', 1), cenLinha('3. Margem de contribuição', 'margem', 1), cenLinha('4. (−) Custos fixos totais', 'custosFixos'), cenLinha('5. Lucro/prejuízo operacional', 'resultado', 1)], { num: [1, 2, 3] })}
      ${par('Ações corretivas e preventivas', p.s6.acoes)}
    </section>`;

    // 7
    h += `<section class="rel-sec"><h2>7. Avaliação Estratégica — Matriz F.O.F.A.</h2>
      <div class="rel-fofa"><div><h4>Forças</h4>${lista(p.s7.forcas)}</div><div><h4>Oportunidades</h4>${lista(p.s7.oportunidades)}</div><div><h4>Fraquezas</h4>${lista(p.s7.fraquezas)}</div><div><h4>Ameaças</h4>${lista(p.s7.ameacas)}</div></div>
    </section>`;

    // 8 + conclusão
    const ref = p.s8.taxaRef;
    h += `<section class="rel-sec"><h2>8. Avaliação do Plano de Negócio</h2>
      ${par('Avaliação', p.s8.avaliacao)}
      <div class="rel-bloco"><h4>Comparação com o mercado financeiro</h4><p>${ref ? e(R.comparacaoTaxa) : 'Rendimento de referência não informado.'}</p></div>
    </section>
    <section class="rel-sec"><h2>Conclusão e pontos de atenção</h2>
      ${avisos.length ? `<ul class="rel-avisos">${avisos.map((a) => `<li class="${a.nivel}"><strong>${a.nivel === 'erro' ? 'Inconsistência' : a.nivel === 'aviso' ? 'Atenção' : 'Observação'}:</strong> ${e(a.texto)}</li>`).join('')}</ul>` : '<p>Nenhuma pendência encontrada na verificação automática.</p>'}
      <p class="peq">Este relatório foi gerado a partir das informações e estimativas fornecidas pelo empreendedor e não substitui a orientação de um contador ou consultor. Parâmetros legais de referência (${e(CFG.legal.conferidoEm)}): ${e(CFG.legal.aviso)}</p>
    </section></article>`;
    void prog;
    return h;
  }

  root.PNRelatorio = { gerar: gerar };
})(typeof self !== 'undefined' ? self : this);
