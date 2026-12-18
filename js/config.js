/* Parâmetros que mudam com a legislação ou com o modelo do plano.
   Ficam separados do código: para atualizar, basta editar este arquivo.
   Os valores legais são de REFERÊNCIA — confira sempre na Receita Federal. */
(function (root) {
  'use strict';

  var CONFIG = {
    versaoApp: '1.0.0',

    // Parâmetros legais (ajuste aqui quando a lei mudar)
    envio: { url: "" },   // endereço do Worker publicado (ex.: https://plano-email.SEU-USUARIO.workers.dev). Vazio = botão de e-mail oculto.
  legal: {
      conferidoEm: '2026-12',
      meiLimiteAnual: 81000,            // faturamento anual máximo do MEI
      meMaxAnual: 360000,               // Microempresa (Simples Nacional)
      eppMaxAnual: 4800000,             // Empresa de Pequeno Porte (Simples Nacional)
      meiMaxEmpregados: 1,
      aviso: 'Valores de referência. Confirme os limites e as regras vigentes na Receita Federal, no Portal do Empreendedor ou com um contador.'
    },

    // 1.5 Setores de atividades
    setores: ['Agropecuária', 'Indústria', 'Comércio', 'Serviços', 'Outros'],

    // 1.6 Forma jurídica. A EIRELI foi extinta em 2021 (Lei 14.382/2022) e convertida em SLU.
    formasJuridicas: [
      { id: 'MEI', nome: 'Microempreendedor Individual - MEI', socios: [1, 1] },
      { id: 'EI', nome: 'Empresário Individual (EI)', socios: [1, 1] },
      { id: 'SLU', nome: 'Sociedade Limitada Unipessoal (SLU)', socios: [1, 1], nota: 'Substitui a antiga EIRELI.' },
      { id: 'LTDA', nome: 'Sociedade Limitada (LTDA)', socios: [2, 99] },
      { id: 'EIRELI', nome: 'EIRELI (extinta em 2021 — empresas antigas foram convertidas em SLU)', socios: [1, 1], legado: true },
      { id: 'OUTRA', nome: 'Outra', socios: [1, 99] }
    ],

    // 5.10 Vida útil de referência da Receita Federal (Receita Federal)
    vidaUtil: { obras: 25, maq: 10, mov: 10, vei: 5, outros: 5 },

    // 5.11 Custos fixos operacionais mensais
    custosFixos: [
      ['aluguel', 'Aluguel'], ['condominio', 'Condomínio'], ['iptu', 'IPTU'], ['agua', 'Água'],
      ['energia', 'Energia elétrica'], ['telefone', 'Telefone / internet'], ['contador', 'Honorários do contador'],
      ['prolabore', 'Pró-labore'], ['manutencao', 'Manutenção dos equipamentos'],
      ['limpeza', 'Material de limpeza'], ['escritorio', 'Material de escritório'],
      ['combustivel', 'Combustível'], ['taxas', 'Taxas diversas'], ['terceiros', 'Serviços de terceiros'],
      ['outras', 'Outras despesas']
    ],

    // 5.7 Impostos. Quem é optante do Simples não recolhe IRPJ, PIS, COFINS e CSLL à parte.
    impostos: [
      ['simples', 'SIMPLES', 'federal'], ['irpj', 'IRPJ', 'federal'], ['pis', 'PIS', 'federal'],
      ['cofins', 'COFINS', 'federal'], ['csll', 'CSLL - Contribuição Social sobre o Lucro Líquido', 'federal'],
      ['icms', 'ICMS - Imposto sobre Circulação de Mercadorias e Serviços', 'estadual'],
      ['iss', 'ISS - Imposto sobre Serviços', 'municipal']
    ],
    impostosForaDoSimples: ['irpj', 'pis', 'cofins', 'csll'],

    ufs: ['AC','AL','AP','AM','BA','CE','DF','ES','GO','MA','MT','MS','MG','PA','PB','PR','PE','PI','RJ','RN','RS','RO','RR','SC','SP','SE','TO'],

    // Seções do plano (ordem do plano)
    secoes: [
      { id: 's1', num: '1', titulo: 'Sumário Executivo' },
      { id: 's2', num: '2', titulo: 'Análise de Mercado' },
      { id: 's3', num: '3', titulo: 'Plano de Marketing' },
      { id: 's4', num: '4', titulo: 'Plano Operacional' },
      { id: 's5', num: '5', titulo: 'Plano Financeiro' },
      { id: 's6', num: '6', titulo: 'Construção de Cenários' },
      { id: 's7', num: '7', titulo: 'Avaliação Estratégica (F.O.F.A.)' },
      { id: 's8', num: '8', titulo: 'Avaliação do Plano de Negócio' },
      { id: 's9', num: '9', titulo: 'Roteiro para Coleta de Informações' }
    ]
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = CONFIG;
  else root.PNConfig = CONFIG;
})(typeof self !== 'undefined' ? self : this);
