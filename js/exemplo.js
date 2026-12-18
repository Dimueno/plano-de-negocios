/* Plano de exemplo (fictício) para conhecer a ferramenta. Os números são ilustrativos. */
(function (root) {
  'use strict';
  const node = typeof module !== 'undefined' && module.exports;
  const M = node ? require('./modelo.js') : root.PNModelo;
  const C = node ? require('./calc.js') : root.PNCalc;

  function criar() {
    const p = M.planoNovo('Exemplo — Cafeteria Grão & Prosa');
    const s1 = p.s1, s2 = p.s2, s3 = p.s3, s4 = p.s4, s5 = p.s5;

    s1.resumo = 'Cafeteria de bairro com cafés especiais, lanches e doces artesanais, voltada a moradores e trabalhadores da região central. Investimento inicial de cerca de R$ 85 mil, com retorno estimado em pouco mais de dois anos.';
    s1.socios = [
      Object.assign(M.novoSocio(), { nome: 'Ana Souza', cidade: 'Belo Horizonte', uf: 'MG', perfil: '8 anos como barista e gerente de cafeteria.', atribuicoes: 'Operação, qualidade do café e equipe.', capital: 30000 }),
      Object.assign(M.novoSocio(), { nome: 'Carlos Lima', cidade: 'Belo Horizonte', uf: 'MG', perfil: 'Administrador, 6 anos em controle financeiro.', atribuicoes: 'Finanças, compras e marketing.', capital: 25000 })
    ];
    s1.empresa = { nome: 'Grão & Prosa Cafeteria Ltda.', doc: '' };
    s1.missao = 'Oferecer café de qualidade e um espaço acolhedor, com atendimento próximo, para transformar a pausa do dia em um bom momento.';
    s1.setores = ['Comércio', 'Serviços'];
    s1.forma = 'LTDA'; s1.simples = 'sim';
    s1.fonte = 'Recursos dos dois sócios e um financiamento bancário para pequenas empresas, que cobre o restante do investimento.';

    s2.publico = 'Moradores e trabalhadores num raio de 1 km, de 20 a 55 anos, renda média, que valorizam qualidade e ambiente.';
    s2.comportamento = 'Compram café no início da manhã e após o almoço; procuram lugar para reuniões informais e uso de notebook.';
    s2.abrangencia = 'Bairro central e ruas comerciais próximas.';
    s2.concorrentes[0] = Object.assign(M.novaConc('Sua empresa'), { qualidade: 'Excelente', preco: 'Médio', pagamento: 'Débito, crédito, PIX', localizacao: 'Esquina movimentada', atendimento: 'Personalizado', servicos: 'Wi-Fi, encomendas', garantias: 'Troca do produto' });
    s2.concorrentes[1] = Object.assign(M.novaConc('Padaria Central'), { qualidade: 'Boa', preco: 'Baixo', pagamento: 'Débito, crédito', localizacao: 'Mesma rua', atendimento: 'Rápido', servicos: 'Balcão', garantias: '—' });
    s2.concorrentes[2] = Object.assign(M.novaConc('Rede de cafés (shopping)'), { qualidade: 'Boa', preco: 'Alto', pagamento: 'Todas', localizacao: '2 km', atendimento: 'Padronizado', servicos: 'Delivery', garantias: 'Política da rede' });
    s2.conclusoes = 'Há espaço para um café de especialidade com preço intermediário e atendimento próximo, sem concorrente direto na rua.';
    s2.fornecedores = [
      Object.assign(M.novoForn(), { descricao: 'Grãos de café especial', nome: 'Torrefação Serra Azul', preco: 'R$ 85/kg', pagamento: '30 dias', prazo: '3 dias', localizacao: 'MG' }),
      Object.assign(M.novoForn(), { descricao: 'Leite e laticínios', nome: 'Laticínios do Vale', preco: 'R$ 5,20/L', pagamento: 'À vista', prazo: '1 dia', localizacao: 'MG' }),
      Object.assign(M.novoForn(), { descricao: 'Salgados e doces (insumos)', nome: 'Atacado Bom Preço', preco: 'Tabela', pagamento: '30 dias', prazo: '2 dias', localizacao: 'Belo Horizonte/MG' })
    ];

    s3.produtos = 'Cafés (espresso, cappuccino, coados), salgados assados e doces artesanais.';
    s3.preco = 'Preços um pouco acima da padaria e abaixo da rede de shopping, conferidos em pesquisa de mercado. Margem alvo de 60% sobre o custo dos insumos.';
    s3.promocao = 'Redes sociais, parceria com escritórios vizinhos, cartão fidelidade (10º café grátis) e degustação na inauguração.';
    s3.comercializacao = 'Venda no balcão e nas mesas; encomendas de salgados e bolos por WhatsApp.';
    s3.local = { endereco: 'Rua das Acácias, 120', bairro: 'Centro', cidade: 'Belo Horizonte', uf: 'MG', fone1: '', fone2: '' };
    s3.justificativa = 'Esquina de grande fluxo de pedestres, perto de escritórios e de uma escola, com ponto de ônibus em frente.';

    s4.layoutDesc = 'Balcão de atendimento na frente, cozinha de apoio aos fundos e salão com 8 mesas. Máquina de espresso no balcão, voltada para o cliente.';
    s4.capMax = 'Cerca de 450 atendimentos por dia.';
    s4.volInicial = 'Cerca de 250 atendimentos por dia nos primeiros meses.';
    s4.processos = 'Compra semanal de insumos; produção de salgados e doces pela manhã; atendimento das 7h às 20h; fechamento de caixa diário.';
    s4.pessoal = [{ cargo: 'Barista', qualif: 'Experiência com café e atendimento' }, { cargo: 'Atendente', qualif: 'Ensino médio, boa comunicação' }, { cargo: 'Cozinheira', qualif: 'Experiência com salgados e confeitaria' }];

    s5.maq = [{ desc: 'Máquina de espresso profissional', qtd: 1, valor: 18000 }, { desc: 'Moedor de café', qtd: 2, valor: 1800 }, { desc: 'Geladeira vitrine', qtd: 1, valor: 6500 }, { desc: 'Forno elétrico', qtd: 1, valor: 3200 }];
    s5.mov = [{ desc: 'Mesas', qtd: 8, valor: 450 }, { desc: 'Cadeiras', qtd: 32, valor: 180 }, { desc: 'Balcão de atendimento', qtd: 1, valor: 5200 }];
    s5.vei = [{ desc: '', qtd: 0, valor: 0 }];
    s5.estoque = [{ desc: 'Grãos de café (kg)', qtd: 40, valor: 85 }, { desc: 'Laticínios e insumos de cozinha', qtd: 1, valor: 1500 }, { desc: 'Descartáveis e embalagens', qtd: 1, valor: 800 }];
    s5.vendasPrazo = [{ pct: 60, dias: 0 }, { pct: 40, dias: 30 }, { pct: 0, dias: 60 }, { pct: 0, dias: 90 }, { pct: 0, dias: 120 }];
    s5.comprasPrazo = [{ pct: 50, dias: 0 }, { pct: 50, dias: 30 }, { pct: 0, dias: 60 }, { pct: 0, dias: 90 }, { pct: 0, dias: 120 }];
    s5.diasEstoque = 7;
    s5.preop = { legal: 2500, obras: 18000, divulg: 3000, cursos: 1500, outras: 1000 };
    s5.produtos = [
      { nome: 'Café espresso', qtd: 2600, preco: 7, custoManual: 1.6, materiais: [] },
      { nome: 'Cappuccino', qtd: 1500, preco: 12, custoManual: 3, materiais: [] },
      { nome: 'Salgados', qtd: 1900, preco: 8, custoManual: 3.5, materiais: [] },
      { nome: 'Doces e bolos (fatia)', qtd: 1100, preco: 11, custoManual: 4, materiais: [] }
    ];
    s5.imp.simples = 8;
    s5.vend = { comissoes: 0, propaganda: 2, cartao: 2.5 };
    s5.mao = [{ funcao: 'Barista', n: 2, salario: 2200, enc: 70 }, { funcao: 'Atendente', n: 2, salario: 1800, enc: 70 }, { funcao: 'Cozinheira', n: 1, salario: 2400, enc: 70 }];
    Object.assign(s5.cf, { aluguel: 4500, iptu: 300, agua: 350, energia: 1400, telefone: 250, contador: 900, prolabore: 6000, manutencao: 300, limpeza: 250, escritorio: 100, taxas: 200 });

    // fontes de recursos: sócios + financiamento cobrindo exatamente o investimento total
    const R = C.calcular(p);
    const total = Math.round(R.investimento.total * 100) / 100;
    s5.fontes.proprios = 55000;
    s5.fontes.terceiros = Math.max(0, Math.round((total - 55000) * 100) / 100);
    s5.fontes.outros = 0;

    p.s6.acoes = 'Se as vendas ficarem abaixo do previsto: reduzir turnos da equipe, renegociar o aluguel e reforçar a divulgação nas redes. Se superarem: ampliar o cardápio de almoço e estudar um segundo balcão.';
    p.s7 = {
      forcas: 'Experiência dos sócios no ramo\nCafé de qualidade\nAtendimento próximo ao cliente\nPonto de grande movimento',
      oportunidades: 'Crescimento do consumo de café especial\nEscritórios próximos sem opção de qualidade\nLinhas de crédito para pequenos negócios',
      fraquezas: 'Marca ainda desconhecida\nDependência de poucos fornecedores\nCapital de giro enxuto',
      ameacas: 'Aumento do preço do café e do aluguel\nEntrada de grande rede no bairro\nQueda do movimento em períodos de férias'
    };
    p.s8.taxaRef = 11;
    p.s8.avaliacao = 'Os números fecham com folga moderada e o retorno ocorre em cerca de dois anos. Os maiores riscos são o preço do café e a fase inicial de vendas; o plano B está descrito na seção 6. Revisar o plano a cada seis meses.';
    p.s9.roteiro.s5 = [{ oque: 'Cotar três fornecedores de café', onde: 'Torrefações da região', como: 'Visita e amostras', quando: 'Antes da inauguração', quem: 'Carlos' }];
    p.s9.roteiro.s2 = [{ oque: 'Pesquisar preços dos concorrentes', onde: 'Bairro e shopping', como: 'Visitas', quando: '2 semanas', quem: 'Ana' }];
    return p;
  }

  root.PNExemplo = { criar: criar };
  if (typeof module !== 'undefined' && module.exports) module.exports = { criar: criar };
})(typeof self !== 'undefined' ? self : this);
