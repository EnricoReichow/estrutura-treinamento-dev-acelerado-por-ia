const test = require('node:test');
const assert = require('node:assert/strict');

const {
  normalizeMonetaryValue,
  normalizePorConta,
} = require('../src/normalizer');

const closeTo = (value, expected) => {
  assert.ok(
    Math.abs(value - expected) < Number.EPSILON * 10,
    `expected ${value} to equal ${expected}`
  );
};

test('normalizeMonetaryValue converts BR formatted currency', () => {
  const result = normalizeMonetaryValue('R$ 1.234,56');

  closeTo(result.value, 1234.56);
  assert.equal(result.source, 'localeBR');
});

test('normalizeMonetaryValue converts BR formatted without symbol', () => {
  const result = normalizeMonetaryValue('1.234,56');

  closeTo(result.value, 1234.56);
  assert.equal(result.source, 'localeBR');
});

test('normalizeMonetaryValue converts US formatted currency', () => {
  const result = normalizeMonetaryValue('1,234.56');

  closeTo(result.value, 1234.56);
  assert.equal(result.source, 'localeUS');
});

test('normalizeMonetaryValue preserves negative numeric inputs', () => {
  const result = normalizeMonetaryValue(-500);

  closeTo(result.value, -500);
  assert.equal(result.source, 'numeric');
});

test('normalizeMonetaryValue rounds half-up to 2 decimals', () => {
  const result = normalizeMonetaryValue('123,455');

  closeTo(result.value, 123.46);
  assert.equal(result.source, 'localeBR');
});

test('normalizePorConta converts values and tracks normalization meta', () => {
  const input = [
    { id: 'BR', nome: 'Receita', grupo: 'receita', valor: 'R$ 1.234,56' },
    { id: 'US', nome: 'Receita US', grupo: 'receita', valor: '1,234.56' },
    { id: 'NU', nome: 'Numérico', grupo: 'receita', valor: 7500 },
  ];

  const { porConta, normalization } = normalizePorConta(input);

  closeTo(porConta[0].valor, 1234.56);
  closeTo(porConta[1].valor, 1234.56);
  closeTo(porConta[2].valor, 7500);

  assert.deepEqual(normalization, {
    localeBR: 1,
    localeUS: 1,
    numeric: 1,
  });

  assert.notEqual(porConta, input, 'normalization should not mutate original array reference');
});
