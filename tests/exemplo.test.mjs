// O plano de exemplo precisa ser coerente: fecha o investimento, dá lucro e não gera inconsistências.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const Modelo = require('../js/modelo.js');
const Calc = require('../js/calc.js');
const Exemplo = require('../js/exemplo.js');

test('plano de exemplo: fontes cobrem o investimento, lucro positivo, sem erros', () => {
  const p = Exemplo.criar();
  const R = Calc.calcular(p);
  assert.ok(R.receita > 0);
  assert.ok(R.dre.resultado > 0, 'resultado deve ser positivo');
  assert.ok(Math.abs(R.investimento.diferenca) <= 1, 'fontes devem cobrir o investimento: ' + R.investimento.diferenca);
  assert.ok(R.indicadores.retornoAnos > 0 && R.indicadores.retornoAnos < 5);
  const erros = Calc.avisos(p, R).filter((a) => a.nivel === 'erro');
  assert.deepEqual(erros, []);
});

test('plano de exemplo sobrevive a exportar e importar (normalizar)', () => {
  const p = Exemplo.criar();
  const volta = Modelo.normalizar(JSON.parse(JSON.stringify(p)));
  assert.deepEqual(Calc.calcular(volta).dre, Calc.calcular(p).dre);
  assert.equal(volta.s1.socios.length, 2);
});
