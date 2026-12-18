/* Montagem das telas (formulários) e atualização dos números calculados. */
(function (root) {
  'use strict';
  const U = root.PNUtil, CFG = root.PNConfig, CALC = root.PNCalc;
  const e = U.esc;
  const ctx = { p: null, R: null };

  // ---------- peças básicas ----------
  function campo(path, label, o) {
    o = o || {};
    const t = o.t || 'text';
    const v = U.getPath(ctx.p, path);
    let corpo;
    if (t === 'area') {
      corpo = `<textarea data-p="${e(path)}" data-t="area" rows="${o.rows || 4}" maxlength="20000" placeholder="${e(o.ph || '')}">${e(v)}</textarea>`;
    } else if (t === 'select') {
      corpo = `<select data-p="${e(path)}" data-t="select"><option value="">Selecione</option>${o.opcoes.map((x) => `<option${x === v ? ' selected' : ''}>${e(x)}</option>`).join('')}</select>`;
    } else if (t === 'money' || t === 'pct' || t === 'int' || t === 'num') {
      corpo = `<input type="text" inputmode="decimal" autocomplete="off" data-p="${e(path)}" data-t="${t}" value="${e(U.paraInput(v, t))}" placeholder="${t === 'int' ? '0' : '0,00'}">`;
    } else {
      corpo = `<input type="text" data-p="${e(path)}" data-t="text" maxlength="${o.max || 200}" value="${e(v)}" placeholder="${e(o.ph || '')}" autocomplete="off">`;
    }
    return `<label class="campo ${o.cls || ''}"><span class="rot">${e(label)}</span>${corpo}${o.hint ? `<small class="dica">${e(o.hint)}</small>` : ''}${o.extra || ''}</label>`;
  }

  function celula(path, c) {
    const t = c.t || 'text';
    const v = U.getPath(ctx.p, path);
    const attrs = `data-p="${e(path)}" data-t="${t}"${c.ro ? ' readonly tabindex="-1"' : ''}${c.en ? ` data-en="${e(c.en.replace('{i}', c._i))}"` : ''}`;
    if (t === 'select') return `<select ${attrs}><option value="">—</option>${c.opcoes.map((x) => `<option${x === v ? ' selected' : ''}>${e(x)}</option>`).join('')}</select>`;
    if (t === 'money' || t === 'pct' || t === 'int' || t === 'num') {
      return `<input type="text" inputmode="decimal" autocomplete="off" ${attrs} value="${e(U.paraInput(v, t))}" placeholder="${t === 'int' ? '0' : '0,00'}" aria-label="${e(c.label)}">`;
    }
    return `<input type="text" ${attrs} maxlength="${c.max || 200}" value="${e(v)}" placeholder="${e(c.ph || '')}" aria-label="${e(c.label)}">`;
  }

  function saida(path, f, cls) { return `<span class="out ${cls || ''}" data-o="${e(path)}" data-f="${f || 'brl'}"></span>`; }

  // tabela de linhas editáveis ligada a um array do plano
  function tabela(o) {
    const arr = U.getPath(ctx.p, o.path) || [];
    const min = o.min === undefined ? 1 : o.min;
    let h = '<div class="tw"><table class="tab ed"><thead><tr>';
    o.cols.forEach((c) => { h += `<th class="${c.num ? 'num' : ''}">${e(c.label)}</th>`; });
    if (o.add) h += '<th class="acao"></th>';
    h += '</tr></thead><tbody>';
    arr.forEach((row, i) => {
      h += '<tr>';
      o.cols.forEach((c) => {
        c._i = i;
        if (c.k) h += `<td data-label="${e(c.label)}" class="${c.num ? 'num' : ''}">${celula(`${o.path}.${i}.${c.k}`, c)}</td>`;
        else if (c.out) h += `<td data-label="${e(c.label)}" class="num">${saida(c.out.replace('{i}', i), c.f)}</td>`;
        else if (c.texto) h += `<td>${e(typeof c.texto === 'function' ? c.texto(i) : c.texto)}</td>`;
      });
      if (o.add) h += `<td class="acao">${arr.length > min ? `<button type="button" class="ic" data-act="del" data-p="${e(o.path)}" data-i="${i}" aria-label="Remover linha ${i + 1}" title="Remover linha">✕</button>` : ''}</td>`;
      h += '</tr>';
    });
    h += '</tbody>';
    if (o.total) {
      // total.col = quantas colunas ficam antes da célula do valor total
      const posicao = o.total.col;
      const resto = o.cols.length - posicao - 1 + (o.add ? 1 : 0);
      h += `<tfoot><tr><td colspan="${posicao}" class="tot-rot">${e(o.total.label || 'Total')}</td><td class="num">${saida(o.total.out, o.total.f)}</td>${resto > 0 ? `<td colspan="${resto}"></td>` : ''}</tr></tfoot>`;
    }
    h += '</table></div>';
    if (o.add) h += `<button type="button" class="sec" data-act="add" data-p="${e(o.path)}" data-tpl="${o.tpl}">+ ${e(o.add)}</button>`;
    return h;
  }

  function card(num, titulo, corpo, ajuda) {
    return `<section class="card" id="c-${num.replace(/\./g, '-')}"><h3><span class="n">${num}</span>${e(titulo)}</h3>${ajuda ? `<p class="ajuda">${ajuda}</p>` : ''}${corpo}</section>`;
  }

  function cabecalho(id, intro) {
    const s = CFG.secoes.filter((x) => x.id === id)[0];
    return `<header class="sec-head"><span class="num">${s.num}</span><div><h2>${e(s.titulo)}</h2>${intro ? `<p>${intro}</p>` : ''}</div></header><div class="avisos" data-sec="${id}" aria-live="polite"></div>`;
  }

  const MONEY = (label, k, extra) => Object.assign({ label: label, k: k, t: 'money', num: true }, extra || {});

  // ---------- Seção 1 ----------
  function s1() {
    const p = ctx.p, s = p.s1;
    let h = cabecalho('s1', 'Resumo do negócio, quem está por trás dele e como a empresa será constituída.');

    h += card('1.1', 'Resumo dos principais pontos do plano',
      campo('s1.resumo', 'Resumo', { t: 'area', rows: 6, ph: 'Qual é o negócio, para quem, quanto precisa de investimento e qual o resultado esperado.' }),
      'É a porta de entrada do plano. Escreva por último, quando já souber os números.');

    let socios = '';
    s.socios.forEach((so, i) => {
      const b = `s1.socios.${i}`;
      socios += `<fieldset class="bloco"><legend>Sócio / empreendedor ${i + 1}</legend>
        <div class="grade g2">${campo(b + '.nome', 'Nome')}${campo(b + '.endereco', 'Endereço')}</div>
        <div class="grade g4">${campo(b + '.cidade', 'Cidade')}${campo(b + '.uf', 'Estado', { t: 'select', opcoes: CFG.ufs })}${campo(b + '.tel1', 'Telefone 1')}${campo(b + '.tel2', 'Telefone 2')}</div>
        ${campo(b + '.perfil', 'Perfil (breve currículo)', { t: 'area', rows: 3 })}
        ${campo(b + '.atribuicoes', 'Atribuições (papel a ser desempenhado na sociedade)', { t: 'area', rows: 3 })}
        ${s.socios.length > 1 ? `<button type="button" class="perigo" data-act="del" data-p="s1.socios" data-i="${i}">Remover este sócio</button>` : ''}
      </fieldset>`;
    });
    socios += `<button type="button" class="sec" data-act="add" data-p="s1.socios" data-tpl="socio">+ Adicionar sócio</button>`;
    h += card('1.2', 'Dados dos empreendedores, experiência profissional e atribuições', socios,
      'Quem são os donos, o que já fizeram e o que cada um vai fazer. Isso conta muito para quem avalia o plano.');

    h += card('1.3', 'Dados do empreendimento',
      `<div class="grade g2">${campo('s1.empresa.nome', 'Nome da empresa')}${campo('s1.empresa.doc', 'CNPJ/CPF', { hint: 'Opcional enquanto a empresa não existe.', extra: '<small class="msg" data-doc="s1.empresa.doc"></small>' })}</div>`);

    h += card('1.4', 'Missão da empresa', campo('s1.missao', 'Missão', { t: 'area', rows: 3, ph: 'Qual a razão de ser do negócio? O que entrega, a quem e com que diferencial.' }),
      'Uma ou duas frases sobre o propósito do negócio.');

    h += card('1.5', 'Setores de atividades',
      `<div class="opcoes">${CFG.setores.map((x) => `<label class="op"><input type="checkbox" data-p="s1.setores" data-t="check" data-v="${e(x)}"${s.setores.indexOf(x) >= 0 ? ' checked' : ''}> ${e(x)}</label>`).join('')}</div>
       ${s.setores.indexOf('Outros') >= 0 ? campo('s1.setorOutro', 'Qual outro setor?') : ''}`,
      'Marque todos que se aplicam. O setor orienta quais impostos e quais quadros se aplicam (por exemplo, ISS para serviços e custo de fabricação para indústria).');

    h += card('1.6', 'Forma jurídica',
      `<div class="opcoes col">${CFG.formasJuridicas.map((f) => `<label class="op"><input type="radio" name="forma" data-p="s1.forma" data-t="radio" value="${e(f.id)}"${s.forma === f.id ? ' checked' : ''}> ${e(f.nome)}</label>`).join('')}</div>
       ${s.forma === 'OUTRA' ? campo('s1.formaOutra', 'Qual?') : ''}`,
      'O sistema confere se o número de sócios e o faturamento estimado combinam com a forma escolhida (veja os avisos no topo).');

    h += card('1.7', 'Enquadramento tributário — âmbito federal',
      `<div class="opcoes"><span class="rot">Optante pelo Simples?</span>
        <label class="op"><input type="radio" name="simples" data-p="s1.simples" data-t="radio" value="sim"${s.simples === 'sim' ? ' checked' : ''}> Sim</label>
        <label class="op"><input type="radio" name="simples" data-p="s1.simples" data-t="radio" value="nao"${s.simples === 'nao' ? ' checked' : ''}> Não</label></div>
       <p class="nota">Quem <strong>não</strong> é optante do Simples recolhe, à parte: IRPJ, PIS, COFINS e CSLL; além de IPI (indústria), ICMS (indústria, comércio e transporte intermunicipal/interestadual) e ISS (serviços). Optante do Simples paga uma alíquota única e o plano ignora IRPJ, PIS, COFINS e CSLL no quadro 5.7.</p>`);

    h += card('1.8', 'Capital social',
      `<div class="tw"><table class="tab"><thead><tr><th>Sócio</th><th class="num">Valor (R$)</th><th class="num">% de participação</th></tr></thead><tbody>
        ${s.socios.map((so, i) => `<tr><td><span data-mirror="s1.socios.${i}.nome" data-fb="Sócio ${i + 1}"></span></td><td class="num">${celula(`s1.socios.${i}.capital`, { t: 'money', label: 'Capital' })}</td><td class="num">${saida(`capital.pct.${i}`, 'pct')}</td></tr>`).join('')}
        </tbody><tfoot><tr><td class="tot-rot">Total</td><td class="num">${saida('capital.total')}</td><td class="num"><span class="out" data-o="capital.total" data-f="cem"></span></td></tr></tfoot></table></div>`,
      'Quanto cada sócio coloca no negócio. As porcentagens são calculadas sozinhas.');

    h += card('1.9', 'Fonte de recursos',
      campo('s1.fonte', 'Descreva a origem dos recursos necessários para abrir a empresa', { t: 'area', rows: 4, ph: 'Economias dos sócios, empréstimo, financiamento, investidor…' }),
      'Aqui você descreve. Os valores ficam no quadro 5.4.');
    return h;
  }

  // ---------- Seção 2 ----------
  function s2() {
    const s = ctx.p.s2;
    let h = cabecalho('s2', 'Quem compra, quem concorre com você e de quem você compra.');
    h += card('2.1', 'Estudo dos clientes',
      campo('s2.publico', 'Público-alvo (perfil dos clientes)', { t: 'area', rows: 3 }) +
      campo('s2.comportamento', 'Comportamento dos clientes (interesses e o que os leva a comprar)', { t: 'area', rows: 3 }) +
      campo('s2.abrangencia', 'Área de abrangência (onde estão os clientes?)', { t: 'area', rows: 3 }),
      'Conhecer o cliente é o ponto de partida: faixa etária, renda, hábitos, motivos de compra e localização.');

    let conc = '';
    s.concorrentes.forEach((c, i) => {
      const b = `s2.concorrentes.${i}`;
      conc += `<fieldset class="bloco"><legend>${i === 0 ? 'Sua empresa' : 'Concorrente ' + i}</legend>
        ${i === 0 ? '' : campo(b + '.nome', 'Nome do concorrente')}
        <div class="grade g4">${campo(b + '.qualidade', 'Qualidade')}${campo(b + '.preco', 'Preço')}${campo(b + '.pagamento', 'Condições de pagamento')}${campo(b + '.localizacao', 'Localização')}</div>
        <div class="grade g3">${campo(b + '.atendimento', 'Atendimento aos clientes')}${campo(b + '.servicos', 'Serviços oferecidos')}${campo(b + '.garantias', 'Garantias oferecidas')}</div>
        ${i > 1 ? `<button type="button" class="perigo" data-act="del" data-p="s2.concorrentes" data-i="${i}">Remover concorrente</button>` : ''}
      </fieldset>`;
    });
    conc += `<button type="button" class="sec" data-act="add" data-p="s2.concorrentes" data-tpl="conc">+ Adicionar concorrente</button>` +
      campo('s2.conclusoes', 'Conclusões', { t: 'area', rows: 4, ph: 'Em que você é melhor? Em que está atrás? O que dá para aprender com eles?' });
    h += card('2.2', 'Estudo dos concorrentes', conc, 'Compare você com os concorrentes diretos em cada critério (ex.: "bom", "R$ 25", "30 dias", "centro", "entrega grátis").');

    h += card('2.3', 'Estudo dos fornecedores', tabela({
      path: 's2.fornecedores', add: 'Adicionar fornecedor', tpl: 'forn', min: 1,
      cols: [
        { k: 'descricao', label: 'Itens a adquirir (matérias-primas, insumos, mercadorias, serviços)' }, { k: 'nome', label: 'Fornecedor' },
        { k: 'preco', label: 'Preço' }, { k: 'pagamento', label: 'Condições de pagamento' }, { k: 'prazo', label: 'Prazo de entrega' }, { k: 'localizacao', label: 'Localização (UF/município)' }
      ]
    }), 'Pesquise mais de um fornecedor por item. Preço, prazo de pagamento e entrega pesam no seu caixa (quadro 5.2).');
    return h;
  }

  // ---------- Seção 3 ----------
  function s3() {
    let h = cabecalho('s3', 'O que você vende, por quanto, como divulga e onde fica.');
    h += card('3.1', 'Descrição dos principais produtos e serviços', campo('s3.produtos', 'Principais produtos (fabricados, revendidos ou serviços prestados)', { t: 'area', rows: 5 }));
    h += card('3.2', 'Preço', campo('s3.preco', 'Como os preços serão definidos?', { t: 'area', rows: 4, ph: 'Preço dos concorrentes, quanto o cliente aceita pagar, margem sobre o custo…' }),
      'O preço pode vir do mercado (o que concorrentes cobram e o cliente paga) ou do custo mais uma margem. Os valores entram no quadro 5.5.');
    h += card('3.3', 'Estratégias promocionais', campo('s3.promocao', 'Divulgação e promoção', { t: 'area', rows: 5, ph: 'Redes sociais, indicação, panfletos, parcerias, descontos de lançamento…' }));
    h += card('3.4', 'Estrutura de comercialização', campo('s3.comercializacao', 'Formas de comercialização e distribuição', { t: 'area', rows: 5, ph: 'Loja física, loja virtual, entrega, representantes, atacado…' }));
    h += card('3.5', 'Localização do negócio',
      `<div class="grade g2">${campo('s3.local.endereco', 'Endereço')}${campo('s3.local.bairro', 'Bairro')}</div>
       <div class="grade g4">${campo('s3.local.cidade', 'Cidade')}${campo('s3.local.uf', 'Estado', { t: 'select', opcoes: CFG.ufs })}${campo('s3.local.fone1', 'Telefone 1')}${campo('s3.local.fone2', 'Telefone 2')}</div>
       ${campo('s3.justificativa', 'Considerações sobre o ponto (localização) que justifiquem a escolha', { t: 'area', rows: 4 })}`);
    return h;
  }

  // ---------- Seção 4 ----------
  function s4() {
    const s = ctx.p.s4;
    let h = cabecalho('s4', 'Como o negócio funciona no dia a dia.');
    const img = s.layoutImg
      ? `<div class="layout-prev"><img src="${e(s.layoutImg)}" alt="Layout enviado"><button type="button" class="perigo" data-act="rmimg">Remover imagem</button></div>`
      : '';
    h += card('4.1', 'Layout ou arranjo físico',
      campo('s4.layoutDesc', 'Descreva como ficarão as principais áreas e onde ficam máquinas, equipamentos e móveis', { t: 'area', rows: 4 }) +
      `<div class="campo"><span class="rot">Croqui (opcional)</span><input type="file" accept="image/png,image/jpeg,image/webp" data-act="img" aria-label="Enviar imagem do layout"><small class="dica">Foto ou desenho do espaço. A imagem é reduzida e fica só no seu navegador.</small></div>${img}`,
      'Um bom arranjo físico reduz deslocamentos e desperdício. Faça um croqui simples e envie a foto.');
    h += card('4.2', 'Capacidade produtiva / comercial / de serviços',
      campo('s4.capMax', 'Qual será a capacidade máxima de produção (ou serviços) e comercialização?', { t: 'area', rows: 3 }) +
      campo('s4.volInicial', 'Qual será o volume inicial de produção (ou serviços) e comercialização?', { t: 'area', rows: 3 }),
      'Sirva-se destes números ao estimar as vendas no quadro 5.5: ninguém vende mais do que consegue produzir ou atender.');
    h += card('4.3', 'Processos operacionais', campo('s4.processos', 'Descreva como serão feitas as principais atividades do negócio', { t: 'area', rows: 6 }));
    h += card('4.4', 'Necessidade de pessoal', tabela({
      path: 's4.pessoal', add: 'Adicionar cargo', tpl: 'pessoal',
      cols: [{ k: 'cargo', label: 'Cargo / função' }, { k: 'qualif', label: 'Qualificações necessárias' }]
    }), 'Os custos de cada cargo entram no quadro 5.9.');
    return h;
  }

  // ---------- Seção 5 ----------
  const PRAZO_ROT = ['À vista', 'A prazo (1)', 'A prazo (2)', 'A prazo (3)', 'A prazo (4)'];

  function tabelaPrazo(path, outBase) {
    return `<div class="tw"><table class="tab"><thead><tr><th>Prazo</th><th class="num">% das operações</th><th class="num">Nº de dias</th><th class="num">Média ponderada (dias)</th></tr></thead><tbody>
      ${PRAZO_ROT.map((r, i) => `<tr><td>${r}</td><td class="num">${celula(`${path}.${i}.pct`, { t: 'pct', label: '%' })}</td><td class="num">${i === 0 ? '<span class="out">0</span>' : celula(`${path}.${i}.dias`, { t: 'int', label: 'Dias' })}</td><td class="num">${saida(`${outBase}.linhas.${i}`, 'num2')}</td></tr>`).join('')}
      </tbody><tfoot><tr><td class="tot-rot">Prazo médio total</td><td class="num">${saida(`${outBase}.pctTotal`, 'pct')}</td><td></td><td class="num">${saida(`${outBase}.total`, 'dias')}</td></tr></tfoot></table></div>`;
  }

  function linhaOut(rot, out, f, forte) { return `<tr${forte ? ' class="forte"' : ''}><td>${rot}</td><td class="num">${saida(out, f)}</td></tr>`; }

  function s5() {
    const p = ctx.p, d5 = p.s5;
    let h = cabecalho('s5', 'Quanto custa começar, quanto entra, quanto sai e se o negócio se sustenta. Preencha na ordem: os números se alimentam entre si.');
    h += `<nav class="mini-indice" aria-label="Quadros do plano financeiro">${['5.1', '5.2', '5.3', '5.4', '5.5', '5.6', '5.7', '5.8', '5.9', '5.10', '5.11', '5.12', '5.13'].map((n) => `<a href="#c-${n.replace('.', '-')}" data-go="c-${n.replace('.', '-')}">${n}</a>`).join('')}</nav>`;

    // 5.1
    function tabItens(path, outBase, titulo) {
      const cols = [{ k: 'desc', label: 'Descrição' }, { k: 'qtd', label: 'Qtde.', t: 'int', num: true }, MONEY('Valor unitário (R$)', 'valor'), { label: 'Total (R$)', out: `${outBase}.linhas.{i}`, num: true }];
      return `<h4>${titulo}</h4>` + tabela({ path: path, cols: cols, add: 'Adicionar item', tpl: 'item', total: { label: 'Subtotal', out: `${outBase}.total`, col: 3 } });
    }
    h += card('5.1', 'Estimativa dos investimentos fixos',
      tabItens('s5.maq', 'fixos.maq', 'A — Máquinas e equipamentos') +
      tabItens('s5.mov', 'fixos.mov', 'B — Móveis e utensílios') +
      tabItens('s5.vei', 'fixos.vei', 'C — Veículos') +
      `<div class="total-geral">Total dos investimentos fixos (A + B + C): ${saida('fixos.total')}</div>`,
      'Bens duráveis que o negócio precisa para funcionar. Pesquise o preço de cada item.');

    // 5.2
    const estoque = tabela({
      path: 's5.estoque', add: 'Adicionar item', tpl: 'item',
      cols: [{ k: 'desc', label: 'Descrição' }, { k: 'qtd', label: 'Qtde.', t: 'int', num: true }, MONEY('Valor unitário (R$)', 'valor'), { label: 'Total (R$)', out: 'giro.estoque.linhas.{i}', num: true }],
      total: { label: 'Total de A', out: 'giro.estoque.total', col: 3 }
    });
    const giro = `<h4>A — Estimativa do estoque inicial</h4>${estoque}
      <h4>B — Caixa mínimo</h4>
      <p class="ajuda">É o dinheiro que precisa estar disponível até as vendas a prazo entrarem no caixa. Calcula-se em quatro passos e depois multiplica-se pelo custo diário.</p>
      <h5>1º passo — Contas a receber: prazo médio de vendas</h5>${tabelaPrazo('s5.vendasPrazo', 'giro.prazoVendas')}
      <h5>2º passo — Fornecedores: prazo médio de compras</h5>${tabelaPrazo('s5.comprasPrazo', 'giro.prazoCompras')}
      <h5>3º passo — Estoques: necessidade média</h5>
      <div class="grade g3">${campo('s5.diasEstoque', 'Tempo médio de permanência em estoque (dias)', { t: 'int', hint: 'Do pedido ao fornecedor até a venda do produto.' })}</div>
      <h5>4º passo — Necessidade líquida de capital de giro (em dias)</h5>
      <div class="tw"><table class="tab resumo"><tbody>
        ${linhaOut('1. Contas a receber — prazo médio de vendas', 'giro.prazoVendas.total', 'dias')}
        ${linhaOut('2. Estoques — necessidade média', 'giro.diasEstoque', 'dias')}
        ${linhaOut('Subtotal 1 (1 + 2)', 'giro.subtotal1', 'dias', true)}
        ${linhaOut('3. Fornecedores — prazo médio de compras', 'giro.subtotal2', 'dias')}
        ${linhaOut('Necessidade líquida de capital de giro (Subtotal 1 − Subtotal 2)', 'giro.necessidadeDias', 'dias', true)}
      </tbody></table></div>
      <h5>Caixa mínimo</h5>
      <div class="tw"><table class="tab resumo"><tbody>
        ${linhaOut('1. Custo fixo mensal (quadro 5.11)', 'giro.custoFixo')}
        ${linhaOut('2. Custo variável mensal (quadro 5.12)', 'giro.custoVariavel')}
        ${linhaOut('3. Custo total da empresa (1 + 2)', 'giro.custoTotal')}
        ${linhaOut('4. Custo total diário (3 ÷ 30 dias)', 'giro.custoDiario')}
        ${linhaOut('5. Necessidade líquida de capital de giro (dias)', 'giro.necessidadeDias', 'dias')}
        ${linhaOut('Total de B — Caixa mínimo (4 × 5)', 'giro.caixaMinimo', 'brl', true)}
      </tbody></table></div>
      <h5>Capital de giro (resumo)</h5>
      <div class="tw"><table class="tab resumo"><tbody>
        ${linhaOut('A — Estoque inicial', 'giro.estoque.total')}
        ${linhaOut('B — Caixa mínimo', 'giro.caixaMinimo')}
        ${linhaOut('Total do capital de giro (A + B)', 'giro.total', 'brl', true)}
      </tbody></table></div>`;
    h += card('5.2', 'Capital de giro', giro, 'Recurso necessário para o dia a dia: comprar estoque, financiar as vendas a prazo e pagar as contas. Quanto mais você demora a receber e mais mercadoria fica parada, mais caixa precisa ter. Os custos mensais vêm sozinhos dos quadros 5.11 e 5.12.');

    // 5.3
    h += card('5.3', 'Investimentos pré-operacionais',
      `<div class="grade g3">${campo('s5.preop.legal', 'Despesas de legalização (R$)', { t: 'money' })}${campo('s5.preop.obras', 'Obras civis e/ou reformas (R$)', { t: 'money' })}${campo('s5.preop.divulg', 'Divulgação (R$)', { t: 'money' })}${campo('s5.preop.cursos', 'Cursos e treinamentos (R$)', { t: 'money' })}${campo('s5.preop.outras', 'Outras despesas (R$)', { t: 'money' })}</div>
       <div class="total-geral">Total: ${saida('preop.total')}</div>`,
      'Gastos antes de abrir as portas: registro da empresa, reforma, inauguração, treinamentos.');

    // 5.4
    h += card('5.4', 'Investimento total (resumo)',
      `<div class="tw"><table class="tab resumo"><thead><tr><th>Descrição dos investimentos</th><th class="num">Valor (R$)</th><th class="num">%</th></tr></thead><tbody>
        <tr><td>1. Investimentos fixos (5.1)</td><td class="num">${saida('investimento.fixos')}</td><td class="num">${saida('investimento.pct.fixos', 'pct')}</td></tr>
        <tr><td>2. Capital de giro (5.2)</td><td class="num">${saida('investimento.giro')}</td><td class="num">${saida('investimento.pct.giro', 'pct')}</td></tr>
        <tr><td>3. Investimentos pré-operacionais (5.3)</td><td class="num">${saida('investimento.preop')}</td><td class="num">${saida('investimento.pct.preop', 'pct')}</td></tr>
        <tr class="forte"><td>Total (1 + 2 + 3)</td><td class="num">${saida('investimento.total')}</td><td class="num"><span class="out">100,00%</span></td></tr></tbody></table></div>
       <h4>Fontes de recursos</h4>
       <div class="tw"><table class="tab"><thead><tr><th>Fonte</th><th class="num">Valor (R$)</th><th class="num">%</th></tr></thead><tbody>
        <tr><td>1. Recursos próprios</td><td class="num">${celula('s5.fontes.proprios', { t: 'money', label: 'Recursos próprios' })}</td><td class="num">${saida('investimento.fontesPct.proprios', 'pct')}</td></tr>
        <tr><td>2. Recursos de terceiros</td><td class="num">${celula('s5.fontes.terceiros', { t: 'money', label: 'Recursos de terceiros' })}</td><td class="num">${saida('investimento.fontesPct.terceiros', 'pct')}</td></tr>
        <tr><td>3. Outros</td><td class="num">${celula('s5.fontes.outros', { t: 'money', label: 'Outros' })}</td><td class="num">${saida('investimento.fontesPct.outros', 'pct')}</td></tr></tbody>
        <tfoot><tr><td class="tot-rot">Total das fontes</td><td class="num">${saida('investimento.fontesTotal')}</td><td></td></tr>
        <tr><td class="tot-rot">Falta (+) ou sobra (−) em relação ao investimento total</td><td class="num">${saida('investimento.diferenca', 'brl', 'dif')}</td><td></td></tr></tfoot></table></div>`,
      'Some fixos + giro + pré-operacionais e diga de onde virá o dinheiro. As fontes devem cobrir o total. Se usar financiamento, confirme taxa, carência, prazo e garantias.');

    // 5.5
    h += card('5.5', 'Estimativa do faturamento mensal da empresa', tabela({
      path: 's5.produtos', add: 'Adicionar produto/serviço', tpl: 'produto',
      cols: [{ k: 'nome', label: 'Produto/serviço' }, { k: 'qtd', label: 'Quantidade (estimativa de vendas/mês)', t: 'int', num: true }, MONEY('Preço de venda unitário (R$)', 'preco'), { label: 'Faturamento total (R$)', out: 'produtos.{i}.faturamento', num: true }],
      total: { label: 'Total', out: 'receita', col: 3 }
    }), 'Quantidade × preço de venda, por mês. Seja cauteloso e considere a sazonalidade (Natal, férias…). Use os preços do mercado e a sua capacidade de produção.');

    // 5.6
    let mat = '';
    d5.produtos.forEach((pr, i) => {
      mat += `<h4>Produto ${i + 1}: <span data-mirror="s5.produtos.${i}.nome" data-fb="(sem nome)"></span></h4>` + tabela({
        path: `s5.produtos.${i}.materiais`, add: 'Adicionar material', tpl: 'material',
        cols: [{ k: 'desc', label: 'Material/insumo usado' }, { k: 'qtd', label: 'Quantidade', t: 'num', num: true }, MONEY('Custo unitário (R$)', 'custo'), { label: 'Total (R$)', out: `produtos.${i}.materiaisLinhas.{i}`, num: true }],
        total: { label: 'Custo de materiais por unidade', out: `produtos.${i}.custoUnit`, col: 3 }
      });
    });
    const industria = d5.produtos.some((x) => x.materiais.some((m) => m.qtd * m.custo > 0)) || ctx.p.s1.setores.indexOf('Indústria') >= 0;
    h += `<section class="card" id="c-5-6"><details${industria ? ' open' : ''}><summary><h3 class="inline"><span class="n">5.6</span>Estimativa do custo unitário de matéria-prima, materiais diretos e terceirizações</h3></summary>
      <p class="ajuda">Só para quem fabrica. Liste tudo que entra em <em>uma</em> unidade (matéria-prima + embalagem). Se preencher aqui, o custo unitário do quadro 5.8 passa a vir daqui. Comércio e serviços podem pular.</p>${mat}</details></section>`;

    // 5.7
    const impRows = CFG.impostos.map((c) => `<tr><td>${e(c[1])}<small class="dica"> (${c[2]})</small></td><td class="num">${celula(`s5.imp.${c[0]}`, { t: 'pct', label: c[0], en: `impostos.linhas.${c[0]}.ativo` })}</td><td class="num">${saida('receita')}</td><td class="num">${saida(`impostos.linhas.${c[0]}.valor`)}</td></tr>`).join('');
    const vendRows = [['comissoes', 'Comissões'], ['propaganda', 'Propaganda'], ['cartao', 'Taxa de administração do cartão de crédito']].map((c) => `<tr><td>${c[1]}</td><td class="num">${celula(`s5.vend.${c[0]}`, { t: 'pct', label: c[1] })}</td><td class="num">${saida('receita')}</td><td class="num">${saida(`vendas.linhas.${c[0]}.valor`)}</td></tr>`).join('');
    h += card('5.7', 'Estimativa dos custos de comercialização',
      `<div class="tw"><table class="tab"><thead><tr><th>Descrição</th><th class="num">%</th><th class="num">Faturamento estimado (5.5)</th><th class="num">Custo total (R$)</th></tr></thead><tbody>
        <tr class="grupo"><td colspan="4">1. Impostos</td></tr>${impRows}
        <tr class="forte"><td colspan="3">Subtotal 1</td><td class="num">${saida('impostos.total')}</td></tr>
        <tr class="grupo"><td colspan="4">2. Gastos com vendas</td></tr>${vendRows}
        <tr class="forte"><td colspan="3">Subtotal 2</td><td class="num">${saida('vendas.total')}</td></tr>
        <tr class="forte"><td colspan="3">TOTAL (Subtotal 1 + 2)</td><td class="num"><span class="out" data-o="custoComerc" data-f="brl"></span></td></tr></tbody></table></div>`,
      'Impostos e gastos que acompanham as vendas (custos variáveis). Informe o percentual de cada um sobre o faturamento. Campos que não se aplicam ao seu enquadramento ficam desativados.');

    // 5.8
    h += card('5.8', 'Apuração dos custos dos materiais diretos e/ou mercadorias vendidas (CMD/CMV)',
      `<div class="tw"><table class="tab"><thead><tr><th>Produto/serviço</th><th class="num">Estimativa de vendas (un.)</th><th class="num">Custo unitário de materiais/aquisição (R$)</th><th class="num">Custo unitário usado (R$)</th><th class="num">CMD/CMV (R$)</th></tr></thead><tbody>
      ${d5.produtos.map((pr, i) => `<tr><td><span data-mirror="s5.produtos.${i}.nome" data-fb="Produto ${i + 1}"></span></td><td class="num"><span data-mirror="s5.produtos.${i}.qtd" data-mf="num0"></span></td>
        <td class="num">${celula(`s5.produtos.${i}.custoManual`, { t: 'money', label: 'Custo unitário', en: `produtos.${i}.manual` })}</td><td class="num">${saida(`produtos.${i}.custoUnit`)}</td><td class="num">${saida(`produtos.${i}.cmv`)}</td></tr>`).join('')}
      </tbody><tfoot><tr><td class="tot-rot" colspan="4">TOTAL</td><td class="num">${saida('cmv')}</td></tr></tfoot></table></div>`,
      'Quanto custa o que foi vendido: quantidade vendida × custo de fabricação ou de compra. É um custo variável. Se o produto tem composição no quadro 5.6, o custo vem de lá.');

    // 5.9
    h += card('5.9', 'Estimativa dos custos com mão de obra', tabela({
      path: 's5.mao', add: 'Adicionar função', tpl: 'mao',
      cols: [{ k: 'funcao', label: 'Função' }, { k: 'n', label: 'Nº de empregados', t: 'int', num: true }, MONEY('Salário mensal (R$)', 'salario'), { k: 'enc', label: 'Encargos sociais (%)', t: 'pct', num: true }, { label: 'Encargos (R$)', out: 'mao.linhas.{i}.encargos', num: true }, { label: 'Total (R$)', out: 'mao.linhas.{i}.total', num: true }],
      total: { label: 'Total', out: 'mao.total', col: 5 }
    }), 'Salário + encargos (FGTS, INSS, férias, 13º, aviso prévio…). Pergunte ao contador qual percentual de encargos se aplica ao seu caso; o pró-labore do dono não entra aqui, vai no quadro 5.11.');

    // 5.10
    const vida = (k, rot, valorOut, extra) => `<tr><td>${rot}</td><td class="num">${extra || saida(valorOut)}</td><td class="num">${celula(`s5.deprec.${k}`, { t: 'int', label: 'Vida útil' })}</td><td class="num">${saida(`deprec.linhas.${k}.anual`)}</td><td class="num">${saida(`deprec.linhas.${k}.mensal`)}</td></tr>`;
    h += card('5.10', 'Estimativa do custo com depreciação',
      `<div class="tw"><table class="tab"><thead><tr><th>Ativos fixos</th><th class="num">Valor do bem (R$)</th><th class="num">Vida útil (anos)</th><th class="num">Depreciação anual (R$)</th><th class="num">Depreciação mensal (R$)</th></tr></thead><tbody>
        ${vida('obras', 'Obras civis/reformas (5.3)', 'deprec.linhas.obras.valor')}
        ${vida('maq', 'Máquinas e equipamentos (5.1 A)', 'deprec.linhas.maq.valor')}
        ${vida('mov', 'Móveis e utensílios (5.1 B)', 'deprec.linhas.mov.valor')}
        ${vida('vei', 'Veículos (5.1 C)', 'deprec.linhas.vei.valor')}
        ${vida('outros', 'Outros', '', celula('s5.deprec.outrosValor', { t: 'money', label: 'Outros bens' }))}
        </tbody><tfoot><tr><td class="tot-rot">Total</td><td class="num">${saida('deprec.total.valor')}</td><td></td><td class="num">${saida('deprec.total.anual')}</td><td class="num">${saida('deprec.total.mensal')}</td></tr></tfoot></table></div>`,
      'Valor do bem ÷ vida útil = depreciação anual; ÷ 12 = mensal. Não sai dinheiro do caixa, mas é custo e serve de reserva para trocar o bem. Prazos de referência da Receita Federal: imóveis 25 anos; máquinas 10; equipamentos 5; móveis e utensílios 10; veículos 5; computadores 3. Os valores vêm dos quadros 5.1 e 5.3.');

    // 5.11
    h += card('5.11', 'Estimativa dos custos fixos operacionais mensais',
      `<div class="grade g3">${CFG.custosFixos.map((c) => campo(`s5.cf.${c[0]}`, c[1] + ' (R$/mês)', { t: 'money' })).join('')}</div>
       <div class="tw"><table class="tab resumo"><tbody>
        ${linhaOut('Salários + encargos (quadro 5.9)', 'custosFixos.salarios')}
        ${linhaOut('Depreciação (quadro 5.10)', 'custosFixos.depreciacao')}
        ${linhaOut('Total dos custos fixos mensais', 'custosFixos.total', 'brl', true)}
       </tbody></table></div>`,
      'Gastos que existem mesmo se você não vender nada. Trabalhe com margem de segurança. Não esqueça o pró-labore (a remuneração do dono) e, se for MEI, o valor fixo mensal do DAS em "Taxas diversas".');

    // 5.12
    const dreRow = (q, rot, o, forte) => `<tr${forte ? ' class="forte"' : ''}><td>${q}</td><td>${rot}</td><td class="num">${saida('dre.' + o)}</td><td class="num"><span class="out" data-o="dre.${o}" data-f="pctr"></span></td></tr>`;
    h += card('5.12', 'Demonstrativo de resultados (mensal)',
      `<div class="tw"><table class="tab resumo"><thead><tr><th>Quadro</th><th>Descrição</th><th class="num">R$</th><th class="num">%</th></tr></thead><tbody>
        ${dreRow('5.5', '1. Receita total com vendas', 'receita', true)}
        <tr class="grupo"><td></td><td colspan="3">2. Custos variáveis totais</td></tr>
        ${dreRow('5.8', '(−) Custos com materiais diretos e/ou CMV', 'cmv')}
        ${dreRow('5.7', '(−) Impostos sobre vendas', 'impostos')}
        ${dreRow('5.7', '(−) Gastos com vendas', 'gastosVendas')}
        ${dreRow('', 'Subtotal de 2', 'custoVariavel', true)}
        ${dreRow('', '3. Margem de contribuição (1 − 2)', 'margem', true)}
        ${dreRow('5.11', '4. (−) Custos fixos totais', 'custosFixos')}
        ${dreRow('', '5. Resultado operacional — lucro ou prejuízo (3 − 4)', 'resultado', true)}
       </tbody></table></div>`,
      'Receita menos custos variáveis dá a margem de contribuição; menos os custos fixos, o resultado. Se for negativo, revise preço, custos ou volume antes de seguir.');

    // 5.13
    h += card('5.13', 'Indicadores de viabilidade',
      `<div class="indicadores">
        <div class="ind"><h4>Ponto de equilíbrio</h4><p class="grande">${saida('indicadores.peMensal')}<small>por mês</small></p><p>${saida('indicadores.peAnual')} por ano</p><p class="peq">Custo fixo ÷ índice da margem de contribuição (${saida('indicadores.indiceMargem', 'num2')}). É quanto precisa faturar para pagar todos os custos. Margem de segurança: ${saida('indicadores.margemSeguranca', 'pct')}.</p></div>
        <div class="ind"><h4>Lucratividade</h4><p class="grande">${saida('indicadores.lucratividade', 'pct')}</p><p class="peq">Lucro líquido ÷ receita total × 100. Quanto sobra de lucro de cada R$ 100 vendidos.</p></div>
        <div class="ind"><h4>Rentabilidade</h4><p class="grande">${saida('indicadores.rentabilidadeAnual', 'pct')}<small>ao ano</small></p><p class="peq">Lucro líquido anual ÷ investimento total × 100. Compare com o rendimento de aplicações financeiras (veja a seção 8).</p></div>
        <div class="ind"><h4>Prazo de retorno</h4><p class="grande">${saida('indicadores.retornoAnos', 'anos')}</p><p>${saida('indicadores.retornoMeses', 'meses')}</p><p class="peq">Investimento total ÷ lucro líquido anual. Tempo para recuperar o que foi investido.</p></div>
       </div>
       <p class="nota">Base de cálculo: resultado operacional mensal × 12 como lucro líquido anual (os impostos sobre vendas já foram deduzidos no quadro 5.7).</p>`);
    return h;
  }

  // ---------- Seção 6 ----------
  function s6() {
    const s = ctx.p.s6;
    let h = cabecalho('s6', 'E se as vendas forem piores — ou melhores — do que o esperado? Simule e prepare um plano B.');
    h += card('6.0', 'Premissas dos cenários',
      `<p class="ajuda">Informe a variação em relação ao cenário provável (use negativo para queda). Impostos e gastos com vendas acompanham o faturamento.</p>
       <div class="tw"><table class="tab"><thead><tr><th>Variação</th><th class="num">Pessimista</th><th class="num">Otimista</th></tr></thead><tbody>
        <tr><td>Vendas (quantidade) %</td><td class="num">${celula('s6.pess.vendas', { t: 'pct', label: 'Vendas pessimista' })}</td><td class="num">${celula('s6.otim.vendas', { t: 'pct', label: 'Vendas otimista' })}</td></tr>
        <tr><td>Custo unitário dos materiais/mercadorias %</td><td class="num">${celula('s6.pess.custoVar', { t: 'pct', label: 'Custo pessimista' })}</td><td class="num">${celula('s6.otim.custoVar', { t: 'pct', label: 'Custo otimista' })}</td></tr>
        <tr><td>Custos fixos %</td><td class="num">${celula('s6.pess.fixos', { t: 'pct', label: 'Fixos pessimista' })}</td><td class="num">${celula('s6.otim.fixos', { t: 'pct', label: 'Fixos otimista' })}</td></tr>
       </tbody></table></div>`);
    const L = (rot, o, forte) => `<tr${forte ? ' class="forte"' : ''}><td>${rot}</td>${['provavel', 'pessimista', 'otimista'].map((c) => `<td class="num">${saida(`cenarios.${c}.${o}`)}<small class="pc" data-o="cenarios.${c}.${o}" data-f="pctbase" data-base="cenarios.${c}.receita"></small></td>`).join('')}</tr>`;
    h += card('6.1', 'Comparativo de cenários (mensal)',
      `<div class="tw"><table class="tab resumo"><thead><tr><th>Descrição</th><th class="num">Cenário provável</th><th class="num">Cenário pessimista</th><th class="num">Cenário otimista</th></tr></thead><tbody>
        ${L('1. Receita total com vendas', 'receita', true)}${L('(−) Custos com materiais diretos e/ou CMV', 'cmv')}${L('(−) Impostos sobre vendas', 'impostos')}${L('(−) Gastos com vendas', 'gastosVendas')}
        ${L('2. Custos variáveis totais', 'custoVariavel', true)}${L('3. Margem de contribuição (1 − 2)', 'margem', true)}${L('4. (−) Custos fixos totais', 'custosFixos')}${L('5. Lucro/prejuízo operacional (3 − 4)', 'resultado', true)}
       </tbody></table></div>`);
    h += card('6.2', 'Ações corretivas e preventivas',
      campo('s6.acoes', 'O que fazer se o cenário pessimista acontecer? E se o otimista acontecer?', { t: 'area', rows: 6, ph: 'Reduzir estoque, renegociar aluguel, reforçar divulgação, ampliar produção…' }),
      'Pense em vendas menores nos primeiros meses, atraso na abertura, necessidade de mais capital, reação dos concorrentes. Tenha sempre um plano B.');
    return h;
  }

  // ---------- Seção 7 ----------
  function s7() {
    let h = cabecalho('s7', 'Pontos fortes e fracos do negócio e do mercado. Seja honesto: nem pessimista, nem otimista demais. Uma ideia por linha.');
    h += `<div class="fofa">
      <section class="card f"><h3>Forças <small>(internas — vantagens)</small></h3>${campo('s7.forcas', 'Pontos fortes', { t: 'area', rows: 8, ph: 'Atendimento personalizado\nPreço competitivo\nEquipe treinada' })}</section>
      <section class="card o"><h3>Oportunidades <small>(externas — a favor)</small></h3>${campo('s7.oportunidades', 'Oportunidades do ambiente', { t: 'area', rows: 8, ph: 'Linhas de financiamento\nPoucos concorrentes na região' })}</section>
      <section class="card w"><h3>Fraquezas <small>(internas — desvantagens)</small></h3>${campo('s7.fraquezas', 'Pontos fracos', { t: 'area', rows: 8, ph: 'Pouca experiência no ramo\nCapital limitado' })}</section>
      <section class="card a"><h3>Ameaças <small>(externas — contra)</small></h3>${campo('s7.ameacas', 'Ameaças do ambiente', { t: 'area', rows: 8, ph: 'Impostos elevados\nEntrada de grandes redes' })}</section>
    </div>`;
    return h;
  }

  // ---------- Seção 8 ----------
  function s8() {
    let h = cabecalho('s8', 'O plano ajuda a responder: "vale a pena abrir, manter ou ampliar o meu negócio?"');
    h += card('8.1', 'Comparação com o mercado financeiro',
      `<div class="grade g3">${campo('s8.taxaRef', 'Rendimento de referência no mercado financeiro (% ao ano)', { t: 'pct', hint: 'Ex.: o rendimento de uma aplicação segura. Pesquise a taxa atual.' })}</div>
       <p class="comparacao" data-o="comparacaoTaxa" data-f="txt"></p>`,
      'A rentabilidade do negócio deve ser maior que a de uma aplicação financeira segura, para compensar o risco e o trabalho de empreender.');
    h += card('8.2', 'Avaliação do plano de negócio', campo('s8.avaliacao', 'Sua avaliação', { t: 'area', rows: 10, ph: 'Os números fecham? Os riscos são aceitáveis? O que precisa ser revisto? Quando o plano será revisitado?' }),
      'Plano de negócio é "feito a lápis": revise de tempos em tempos, conforme o mercado muda.');
    return h;
  }

  // ---------- Seção 9 ----------
  function s9() {
    let h = cabecalho('s9', 'Para cada etapa do plano, liste o que ainda precisa ser pesquisado, onde, como, até quando e quem faz (método 5W).');
    CFG.secoes.slice(0, 8).forEach((sec, i) => {
      h += card(`9.${i + 1}`, `${sec.num}. ${sec.titulo}`, tabela({
        path: `s9.roteiro.s${i + 1}`, add: 'Adicionar linha', tpl: 'rot',
        cols: [{ k: 'oque', label: 'O quê (atividade)' }, { k: 'onde', label: 'Onde (local)' }, { k: 'como', label: 'Como (método)' }, { k: 'quando', label: 'Quando (prazo)' }, { k: 'quem', label: 'Quem (responsável)' }]
      }));
    });
    return h;
  }

  // ---------- Revisão ----------
  function revisao() {
    let h = `<header class="sec-head"><span class="num">✓</span><div><h2>Revisão do plano</h2><p>Andamento de cada seção e pontos que merecem atenção antes de gerar o relatório.</p></div></header>
      <section class="card"><h3>Andamento</h3><div class="progresso">${CFG.secoes.map((s) => `<a class="pg" href="#${s.id}" data-go-sec="${s.id}"><span>${s.num}. ${e(s.titulo)}</span><span class="barra"><i data-prog="${s.id}"></i></span><b data-progn="${s.id}">0%</b></a>`).join('')}</div></section>
      <section class="card"><h3>Pontos de atenção</h3><div class="avisos" data-sec="*"></div></section>
      <section class="card"><h3>Resultados em resumo</h3><div class="indicadores">
        <div class="ind"><h4>Investimento total</h4><p class="grande">${saida('investimento.total')}</p></div>
        <div class="ind"><h4>Faturamento mensal</h4><p class="grande">${saida('receita')}</p></div>
        <div class="ind"><h4>Resultado mensal</h4><p class="grande">${saida('dre.resultado', 'brl', 'dif')}</p></div>
        <div class="ind"><h4>Ponto de equilíbrio</h4><p class="grande">${saida('indicadores.peMensal')}</p></div>
        <div class="ind"><h4>Rentabilidade</h4><p class="grande">${saida('indicadores.rentabilidadeAnual', 'pct')}</p></div>
        <div class="ind"><h4>Retorno</h4><p class="grande">${saida('indicadores.retornoAnos', 'anos')}</p></div></div></section>
      <p><button type="button" class="prim" data-go-sec="relatorio">Gerar relatório final →</button></p>`;
    return h;
  }

  // ---------- Dados do responsável (liberam o relatório) ----------
  function contato() {
    const c = ctx.p.contato;
    return `<section class="card gate no-print"><h3>Seus dados para finalizar o plano</h3>
      <p class="ajuda">Informe quem está elaborando o plano. Estes dados aparecem na capa do relatório e identificam o seu arquivo. Neste momento ficam <strong>somente neste navegador</strong>; nada é enviado a servidores.</p>
      <div class="grade g3">${campo('contato.nome', 'Nome completo', { max: 100 })}${campo('contato.telefone', 'Telefone / WhatsApp', { max: 30 })}${campo('contato.email', 'E-mail', { max: 120 })}</div>
      <label class="op aceite"><input type="checkbox" data-p="contato.aceite" data-t="bool"${c.aceite ? ' checked' : ''}> Concordo em informar estes dados, em tê-los impressos na capa do relatório e, se eu pedir o envio por e-mail, em que o plano seja enviado ao meu e-mail e uma cópia (com meus dados e o plano) chegue ao desenvolvedor da ferramenta. <a href="privacidade.html" target="_blank" rel="noopener">Política de privacidade</a>.</label>
      <p class="msg ruim" data-erro-contato></p>
      <p><button type="button" class="prim" data-act="liberar">Liberar meu relatório</button></p></section>`;
  }

  const SECOES = { contato: contato, s1: s1, s2: s2, s3: s3, s4: s4, s5: s5, s6: s6, s7: s7, s8: s8, s9: s9, revisao: revisao };

  function montar(id, p, R) {
    ctx.p = p; ctx.R = R;
    return SECOES[id]();
  }

  // ---------- atualização dos valores calculados ----------
  function formatar(v, f, el, R) {
    if (v === undefined || v === null || (typeof v === 'number' && !isFinite(v))) return '—';
    switch (f) {
      case 'brl': return U.brl(v);
      case 'pct': return U.pct(v);
      case 'cem': return v > 0 ? '100,00%' : '—';
      case 'dias': return U.num1(v) + ' dias';
      case 'anos': return U.num2(v) + ' anos';
      case 'meses': return U.num1(v) + ' meses';
      case 'num2': return U.num2(v);
      case 'num0': return U.num0(v);
      case 'pctr': { const base = U.getPath(R, el.dataset.base || 'dre.receita'); return base ? U.pct(v / base * 100) : '—'; }
      case 'pctbase': { const base = U.getPath(R, el.dataset.base); return base ? U.pct(v / base * 100) : ''; }
      case 'txt': return String(v);
      default: return String(v);
    }
  }

  function atualizarSaidas(raiz, p, R, avisos, prog) {
    R.custoComerc = R.impostos.total + R.vendas.total;
    const ind = R.indicadores, ref = p.s8.taxaRef;
    R.comparacaoTaxa = !R.investimento.total ? 'Preencha o plano financeiro para comparar.'
      : !ref ? 'Informe o rendimento de referência para comparar.'
      : ind.rentabilidadeAnual > ref ? `A rentabilidade do negócio (${U.pct(ind.rentabilidadeAnual)} ao ano) supera a referência de ${U.pct(ref)}: o negócio compensa o risco, em tese.`
      : `A rentabilidade do negócio (${U.pct(ind.rentabilidadeAnual)} ao ano) não supera a referência de ${U.pct(ref)}. Reavalie: o mercado financeiro rende mais com menos risco.`;
    R.produtos.forEach((x) => { x.manual = !x.usaMateriais; });

    raiz.querySelectorAll('[data-o]').forEach((el) => {
      const v = U.getPath(R, el.dataset.o);
      el.textContent = formatar(v, el.dataset.f || 'brl', el, R);
      if (el.classList.contains('dif')) { el.classList.toggle('neg', v < -0.005); el.classList.toggle('pos', v > 0.005); }
    });
    raiz.querySelectorAll('[data-mirror]').forEach((el) => {
      const v = U.getPath(p, el.dataset.mirror);
      el.textContent = el.dataset.mf === 'num0' ? U.num0(v || 0) : ((v || '') || el.dataset.fb || '');
    });
    raiz.querySelectorAll('[data-en]').forEach((el) => {
      const ok = !!U.getPath(R, el.dataset.en);
      el.disabled = !ok;
      el.title = ok ? '' : 'Não se aplica a este enquadramento/composição de custo.';
    });
    raiz.querySelectorAll('[data-doc]').forEach((el) => {
      const r = CALC.docValido(U.getPath(p, el.dataset.doc));
      el.textContent = r === null ? '' : r ? '✓ Documento válido' : '✗ Documento inválido';
      el.className = 'msg ' + (r === null ? '' : r ? 'ok' : 'ruim');
    });
    raiz.querySelectorAll('.avisos[data-sec]').forEach((box) => {
      const sec = box.dataset.sec;
      const lista = avisos.filter((a) => sec === '*' || a.secao === sec);
      const ordem = { erro: 0, aviso: 1, info: 2 };
      lista.sort((a, b) => ordem[a.nivel] - ordem[b.nivel]);
      const icone = { erro: '⛔', aviso: '⚠️', info: 'ℹ️' };
      box.innerHTML = lista.length
        ? lista.map((a) => `<div class="aviso ${a.nivel}"><span aria-hidden="true">${icone[a.nivel]}</span><span>${e(a.texto)}</span></div>`).join('')
        : (sec === '*' ? '<div class="aviso ok"><span aria-hidden="true">✅</span><span>Nenhuma pendência encontrada.</span></div>' : '');
    });
    raiz.querySelectorAll('[data-prog]').forEach((el) => { el.style.width = (prog[el.dataset.prog] || 0) + '%'; });
    raiz.querySelectorAll('[data-progn]').forEach((el) => { el.textContent = (prog[el.dataset.progn] || 0) + '%'; });
  }

  root.PNUI = { montar: montar, atualizarSaidas: atualizarSaidas };
})(typeof self !== 'undefined' ? self : this);
