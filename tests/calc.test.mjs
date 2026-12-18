// Testes dos cálculos. Rodar com:  node --test tests/
// Os números de referência vêm de exemplos resolvidos de plano financeiro (seção 5).
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const Modelo = require('../js/modelo.js');
const Calc = require('../js/calc.js');

const perto = (a, b, tol = 0.005) => assert.ok(Math.abs(a - b) <= tol, `esperado ~${b}, veio ${a}`);

function plano(ajuste) {
  const p = Modelo.planoNovo('teste');
  if (ajuste) ajuste(p);
  return p;
}

test('5.2 prazo médio de vendas = 36 dias, compras = 15 dias, necessidade líquida = 26 dias', () => {
  const p = plano((p) => {
    p.s5.vendasPrazo = [{ pct: 20, dias: 0 }, { pct: 45, dias: 30 }, { pct: 30, dias: 60 }, { pct: 5, dias: 90 }, { pct: 0, dias: 120 }];
    p.s5.comprasPrazo = [{ pct: 50, dias: 0 }, { pct: 50, dias: 30 }, { pct: 0, dias: 60 }, { pct: 0, dias: 90 }, { pct: 0, dias: 120 }];
    p.s5.diasEstoque = 5;
  });
  const R = Calc.calcular(p);
  perto(R.giro.prazoVendas.total, 36);
  perto(R.giro.prazoCompras.total, 15);
  perto(R.giro.subtotal1, 41);
  perto(R.giro.necessidadeDias, 26);
});

test('5.2 caixa mínimo: custo total 13.400 / 30 x 26 dias (o exemplo de referência arredonda para 11.613,16)', () => {
  const p = plano((p) => {
    p.s5.vendasPrazo[1] = { pct: 100, dias: 36 };
    p.s5.comprasPrazo[1] = { pct: 100, dias: 15 };
    p.s5.diasEstoque = 5;                      // 36 + 5 - 15 = 26
    p.s5.cf.aluguel = 4400;                    // custo fixo
    p.s5.produtos[0] = { nome: 'x', qtd: 1, preco: 20000, custoManual: 9000, materiais: [] }; // custo variável 9.000
  });
  const R = Calc.calcular(p);
  perto(R.giro.custoFixo, 4400);
  perto(R.giro.custoVariavel, 9000);
  perto(R.giro.custoTotal, 13400);
  perto(R.giro.necessidadeDias, 26);
  perto(R.giro.caixaMinimo, 11613.33, 0.2);
});

test('5.2 necessidade de giro negativa não gera caixa mínimo negativo', () => {
  const p = plano((p) => {
    p.s5.vendasPrazo[0] = { pct: 100, dias: 0 };
    p.s5.comprasPrazo[1] = { pct: 100, dias: 30 };
    p.s5.cf.aluguel = 3000;
  });
  const R = Calc.calcular(p);
  assert.ok(R.giro.necessidadeDias < 0);
  assert.equal(R.giro.caixaMinimo, 0);
});

test('5.10 depreciação: máquina de R$ 5.000 em 5 anos = R$ 1.000/ano = R$ 83,33/mês', () => {
  const p = plano((p) => {
    p.s5.maq = [{ desc: 'máquina de costura', qtd: 1, valor: 5000 }];
    p.s5.deprec.maq = 5;
  });
  const R = Calc.calcular(p);
  perto(R.deprec.linhas.maq.anual, 1000);
  perto(R.deprec.linhas.maq.mensal, 83.33);
  perto(R.custosFixos.depreciacao, 83.33);       // entra nos custos fixos (5.11)
});

// ATENÇÃO: o exemplo de referência imprime "Tecido 4 m x R$ 2,50 = R$ 15,00" e total R$ 19,15, mas 4 x 2,50 = 10,00.
// O total correto é R$ 14,15. O programa calcula o valor certo; este teste fixa isso.
test('5.6 custo unitário da calça masculina = R$ 14,15 (o exemplo de referência traz 19,15 por erro de conta no tecido)', () => {
  const p = plano((p) => {
    p.s5.produtos[0] = {
      nome: 'calça', qtd: 10, preco: 80, custoManual: 0,
      materiais: [
        { desc: 'tecido', qtd: 4, custo: 2.5 }, { desc: 'elástico', qtd: 2, custo: 0.3 },
        { desc: 'linha', qtd: 15, custo: 0.1 }, { desc: 'zíper', qtd: 1, custo: 0.8 },
        { desc: 'botão', qtd: 4, custo: 0.1 }, { desc: 'etiqueta', qtd: 1, custo: 0.3 },
        { desc: 'saco', qtd: 1, custo: 0.05 }, { desc: 'caixa', qtd: 1, custo: 0.5 }
      ]
    };
  });
  const R = Calc.calcular(p);
  perto(R.produtos[0].custoUnit, 14.15);
  perto(R.cmv, 141.5);                            // 5.8: 10 unidades x 14,15
});

test('5.13 ponto de equilíbrio: receita 100.000, custo variável 70.000, fixo 19.500 (anual) => 65.000', () => {
  // mesmos números em base mensal (÷ 12)
  const p = plano((p) => {
    p.s5.produtos[0] = { nome: 'x', qtd: 1, preco: 100000 / 12, custoManual: 70000 / 12, materiais: [] };
    p.s5.cf.aluguel = 19500 / 12;
  });
  const R = Calc.calcular(p);
  perto(R.indicadores.indiceMargem, 0.30, 1e-9);
  perto(R.indicadores.peAnual, 65000, 0.01);
});

test('5.13 lucratividade 8%, rentabilidade 25% a.a., retorno em 4 anos', () => {
  const p = plano((p) => {
    p.s5.produtos[0] = { nome: 'x', qtd: 1, preco: 100000 / 12, custoManual: 0, materiais: [] };
    p.s5.cf.aluguel = (100000 - 8000) / 12;        // lucro anual = 8.000
    p.s5.preop.legal = 32000;                      // investimento total = 32.000
  });
  const R = Calc.calcular(p);
  perto(R.indicadores.lucroAnual, 8000, 0.01);
  perto(R.indicadores.lucratividade, 8, 1e-6);
  perto(R.indicadores.rentabilidadeAnual, 25, 1e-6);
  perto(R.indicadores.retornoAnos, 4, 1e-6);
});

test('5.7 optante do Simples ignora IRPJ, PIS, COFINS e CSLL', () => {
  const montar = (simples) => plano((p) => {
    p.s1.simples = simples;
    p.s5.produtos[0] = { nome: 'x', qtd: 1, preco: 1000, custoManual: 0, materiais: [] };
    p.s5.imp.simples = 6; p.s5.imp.irpj = 1.2; p.s5.imp.pis = 0.65; p.s5.imp.cofins = 3; p.s5.imp.csll = 1;
  });
  const com = Calc.calcular(montar('sim'));
  const sem = Calc.calcular(montar('nao'));
  perto(com.impostos.total, 60);
  perto(sem.impostos.total, 60 + 12 + 6.5 + 30 + 10);
});

test('5.4 investimento total = fixos + capital de giro + pré-operacionais e diferença das fontes', () => {
  const p = plano((p) => {
    p.s5.maq = [{ desc: 'a', qtd: 2, valor: 1000 }];
    p.s5.estoque = [{ desc: 'b', qtd: 10, valor: 50 }];
    p.s5.preop.legal = 800;
    p.s5.fontes.proprios = 2000;
  });
  const R = Calc.calcular(p);
  perto(R.investimento.total, 2000 + 500 + 800);
  perto(R.investimento.diferenca, 3300 - 2000);
  perto(R.investimento.pct.fixos + R.investimento.pct.giro + R.investimento.pct.preop, 100, 1e-9);
});

test('6 cenários: pessimista pior e otimista melhor que o provável', () => {
  const p = plano((p) => {
    p.s5.produtos[0] = { nome: 'x', qtd: 100, preco: 50, custoManual: 20, materiais: [] };
    p.s5.cf.aluguel = 1500;
  });
  const R = Calc.calcular(p);
  assert.ok(R.cenarios.pessimista.resultado < R.cenarios.provavel.resultado);
  assert.ok(R.cenarios.otimista.resultado > R.cenarios.provavel.resultado);
  perto(R.cenarios.provavel.resultado, 100 * 50 - 100 * 20 - 1500);
});

test('números no formato brasileiro: "3.000" = três mil, "2,5" e "2.5" = dois e meio', () => {
  const Util = require('../js/util.js');
  assert.equal(Util.parseBR('3.000'), 3000);
  assert.equal(Util.parseBR('1.234.567'), 1234567);
  assert.equal(Util.parseBR('1.234,56'), 1234.56);
  assert.equal(Util.parseBR('2,5'), 2.5);
  assert.equal(Util.parseBR('2.5'), 2.5);
  assert.equal(Util.parseBR('abc'), 0);
  assert.equal(Util.parseBR('-20'), -20);
});

test('CPF e CNPJ: dígitos verificadores', () => {
  assert.equal(Calc.cpfValido('529.982.247-25'), true);
  assert.equal(Calc.cpfValido('111.111.111-11'), false);
  assert.equal(Calc.cpfValido('529.982.247-24'), false);
  assert.equal(Calc.cnpjValido('11.222.333/0001-81'), true);
  assert.equal(Calc.cnpjValido('11.222.333/0001-82'), false);
  assert.equal(Calc.docValido(''), null);
  assert.equal(Calc.docValido('123'), false);
});

test('critérios: MEI com 2 sócios, faturamento acima do limite e 2 empregados geram erros', () => {
  const p = plano((p) => {
    p.s1.forma = 'MEI'; p.s1.simples = 'sim';
    p.s1.socios = [{ ...Modelo.novoSocio(), nome: 'A' }, { ...Modelo.novoSocio(), nome: 'B' }];
    p.s5.produtos[0] = { nome: 'x', qtd: 1000, preco: 100, custoManual: 0, materiais: [] };
    p.s5.mao = [{ funcao: 'aux', n: 2, salario: 1500, enc: 0 }];
  });
  const R = Calc.calcular(p);
  const erros = Calc.avisos(p, R).filter((a) => a.nivel === 'erro').map((a) => a.texto).join(' | ');
  assert.match(erros, /MEI admite no máximo 1/);
  assert.match(erros, /limite do MEI/);
  assert.match(erros, /no máximo 1 empregado/);
});

test('normalizar: aceita lixo sem quebrar e preserva dados válidos', () => {
  const lixo = { s1: { empresa: { nome: 42 }, setores: ['Comércio', 'Inventado'], socios: 'x' }, s5: { maq: [{ qtd: 'a', valor: 5 }], produtos: [{ materiais: [{ qtd: 2, custo: 3 }] }] }, s4: { layoutImg: 'javascript:alert(1)' } };
  const p = Modelo.normalizar(lixo);
  assert.deepEqual(p.s1.setores, ['Comércio']);
  assert.equal(p.s1.empresa.nome, '');
  assert.equal(p.s4.layoutImg, '');
  assert.equal(p.s5.maq[0].qtd, 0);
  assert.equal(p.s5.maq[0].valor, 5);
  assert.equal(p.s5.produtos[0].materiais[0].custo, 3);
  assert.equal(p.s5.vendasPrazo.length, 5);
  Calc.calcular(p);                                // não pode lançar
});

test('plano em branco calcula tudo como zero, sem NaN', () => {
  const R = Calc.calcular(Modelo.planoNovo());
  const json = JSON.stringify(R);
  assert.ok(!/null|NaN|Infinity/.test(json.replace(/"retornoAnos":null|"retornoMeses":null/g, '')));
});
