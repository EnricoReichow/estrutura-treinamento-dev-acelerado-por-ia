const test = require('node:test');
const assert = require('node:assert/strict');

const baseline = require('../../dre-baseline.json');
const otimista = require('../../dre-otimista.json');
const pessimista = require('../../dre-pessimista.json');
const { buildDreCore } = require('../src/assembler');

const CLOCK = { now: () => new Date('2025-01-02T03:04:05.000Z') };

const EXPECTATIONS = {
  baseline: {
    totais: {
      despesasMarketing: 15000,
      despesasGeraisAdm: 10000,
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
    },
    margem: {
      margemBruta: 55.56,
      margemLiquida: 20.44,
    },
  },
  otimista: {
    totais: {
      despesasMarketing: 14000,
      despesasGeraisAdm: 10000,
      receitaBruta: 110000,
      deducoes: 11000,
      receitaLiquida: 99000,
      custoProdutosServicos: 42000,
      lucroBruto: 57000,
      despesasOperacionais: 24000,
      resultadoOperacional: 33000,
      outrasReceitasDespesas: -1500,
      resultadoAntesIR: 31500,
      impostoRenda: 6300,
      resultadoLiquido: 25200,
    },
    margem: {
      margemBruta: 57.58,
      margemLiquida: 25.45,
    },
  },
  pessimista: {
    totais: {
      despesasMarketing: 17000,
      despesasGeraisAdm: 11000,
      receitaBruta: 90000,
      deducoes: 9000,
      receitaLiquida: 81000,
      custoProdutosServicos: 46000,
      lucroBruto: 35000,
      despesasOperacionais: 28000,
      resultadoOperacional: 7000,
      outrasReceitasDespesas: -3000,
      resultadoAntesIR: 4000,
      impostoRenda: 800,
      resultadoLiquido: 3200,
    },
    margem: {
      margemBruta: 43.21,
      margemLiquida: 3.95,
    },
  },
};

const cases = [
  ['baseline', baseline],
  ['otimista', otimista],
  ['pessimista', pessimista],
];

cases.forEach(([name, sample]) => {
  test(`buildDreCore produces expected output for ${name}`, () => {
    const outcome = buildDreCore(sample, { clock: CLOCK });

    assert.equal(outcome.ok, true);
    assert.deepEqual(outcome.value.totais, EXPECTATIONS[name].totais);
    assert.deepEqual(outcome.value.margem, EXPECTATIONS[name].margem);

    // meta sanity checks
    assert.equal(outcome.value.meta.schemaVersion, 1);
    assert.equal(outcome.value.meta.processedAt, '2025-01-02T03:04:05.000Z');
    assert.equal(outcome.value.meta.rounding, 'half-up-2dp');
  });
});
