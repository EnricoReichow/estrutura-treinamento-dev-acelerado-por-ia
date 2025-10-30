const test = require('node:test');
const assert = require('node:assert/strict');

const baseline = require('../../dre-baseline.json');
const { normalizePorConta } = require('../src/normalizer');
const { recalculateTotals } = require('../src/calculator');

const EXPECTED_TOTALS = {
  receitaBruta: 100000,
  deducoes: 10000,
  receitaLiquida: 90000,
  custoProdutosServicos: 40000,
  lucroBruto: 50000,
  despesasOperacionais: 25000,
  resultadoOperacional: 25000,
  outrasReceitasDespesas: -2000,
  resultadoAntesIR: 23000,
  impostoRenda: 4600,
  resultadoLiquido: 18400,
};

test('recalculateTotals reproduces baseline totals from normalized porConta', () => {
  const { porConta } = normalizePorConta(baseline.porConta);
  const result = recalculateTotals(porConta, baseline.totais);

  assert.deepEqual(result.totais, {
    ...baseline.totais,
    ...EXPECTED_TOTALS,
  });

  assert.deepEqual(result.meta.groupSums, {
    receita: 100000,
    deducao: -10000,
    custo: -40000,
    despesa: -25000,
    imposto: -4600,
    outras: -2000,
  });
});

test('recalculateTotals preserves extra totals keys not managed by calculator', () => {
  const inputTotais = {
    receitaBruta: 500,
    deducoes: 100,
    customField: 12345,
  };
  const { porConta } = normalizePorConta(baseline.porConta);

  const result = recalculateTotals(porConta, inputTotais);

  assert.equal(result.totais.customField, 12345);
  assert.equal(result.totais.receitaBruta, EXPECTED_TOTALS.receitaBruta);
  assert.equal(result.totais.deducoes, EXPECTED_TOTALS.deducoes);
});
