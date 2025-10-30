const test = require('node:test');
const assert = require('node:assert/strict');

const baseline = require('../../dre-baseline.json');
const { calculateMargins } = require('../src/margins');

test('calculateMargins derives baseline margins with half-up rounding', () => {
  const result = calculateMargins(baseline.totais);

  assert.deepEqual(result.margem, {
    margemBruta: 55.56,
    margemLiquida: 20.44,
  });

  assert.deepEqual(result.meta, {
    rounding: 'half-up-2dp',
    denominators: {
      receitaLiquida: 90000,
    },
    numerators: {
      margemBruta: 50000,
      margemLiquida: 18400,
    },
    availability: {
      margemBruta: true,
      margemLiquida: true,
    },
  });
});

test('calculateMargins applies half-up rounding rules', () => {
  const result = calculateMargins({
    receitaLiquida: 100,
    lucroBruto: 55.555,
    resultadoLiquido: 20.445,
  });

  assert.deepEqual(result.margem, {
    margemBruta: 55.56,
    margemLiquida: 20.45,
  });
});

test('calculateMargins returns null margins when receitaLiquida is zero or negative', () => {
  const result = calculateMargins({
    receitaLiquida: 0,
    lucroBruto: 1000,
    resultadoLiquido: 500,
  });

  assert.deepEqual(result.margem, {
    margemBruta: null,
    margemLiquida: null,
  });

  assert.deepEqual(result.meta.availability, {
    margemBruta: false,
    margemLiquida: false,
  });
});
