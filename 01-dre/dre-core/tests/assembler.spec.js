const test = require('node:test');
const assert = require('node:assert/strict');

const baseline = require('../../dre-baseline.json');
const { buildDreCore } = require('../src/assembler');

const EXPECTED_TOTALS = {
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
};

const EXPECTED_GROUP_SUMS = {
  receita: 100000,
  deducao: -10000,
  custo: -40000,
  despesa: -25000,
  imposto: -4600,
  outras: -2000,
};

test('buildDreCore composes normalized output with meta for baseline sample', () => {
  const clock = { now: () => new Date('2025-01-02T03:04:05.000Z') };
  const outcome = buildDreCore(baseline, { clock });

  assert.equal(outcome.ok, true);

  assert.deepEqual(outcome.value, {
    periodo: '2025-01',
    moeda: 'BRL',
    totais: EXPECTED_TOTALS,
    porConta: baseline.porConta,
    margem: {
      margemBruta: 55.56,
      margemLiquida: 20.44,
    },
    meta: {
      schemaVersion: 1,
      processedAt: '2025-01-02T03:04:05.000Z',
      rounding: 'half-up-2dp',
      normalization: {
        localeBR: 0,
        localeUS: 0,
        numeric: 7,
      },
      totals: {
        groupSums: EXPECTED_GROUP_SUMS,
        recomputedKeys: [
          'receitaBruta',
          'deducoes',
          'receitaLiquida',
          'custoProdutosServicos',
          'lucroBruto',
          'despesasOperacionais',
          'resultadoOperacional',
          'outrasReceitasDespesas',
          'resultadoAntesIR',
          'impostoRenda',
          'resultadoLiquido',
        ],
      },
      margins: {
        availability: {
          margemBruta: true,
          margemLiquida: true,
        },
        numerators: {
          margemBruta: 50000,
          margemLiquida: 18400,
        },
        denominators: {
          receitaLiquida: 90000,
        },
      },
    },
  });
});

test('buildDreCore returns validation error structure for invalid payload', () => {
  const invalidPayload = JSON.parse(JSON.stringify(baseline));
  delete invalidPayload.periodo;

  const outcome = buildDreCore(invalidPayload);

  assert.equal(outcome.ok, false);
  assert.equal(outcome.error.statusCode, 400);
  assert.equal(outcome.error.body.code, 'VALIDATION_ERROR');
  assert.equal(outcome.error.body.details[0].path, 'root.periodo');
});
