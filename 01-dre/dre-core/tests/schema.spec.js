const test = require('node:test');
const assert = require('node:assert/strict');

const baselineSample = require('../../dre-baseline.json');
const { validateDreCore, validatePayload } = require('../src/validator');
const schema = require('../src/schema');

const clone = (value) => JSON.parse(JSON.stringify(value));

test('schema metadata exposes versioning info', () => {
  assert.equal(schema.version, 1, 'current schema version should be 1');
  assert.ok(schema.$id, 'schema should expose an $id identifier');
  assert.equal(
    schema.errorPathFormat,
    'root.<field>[i].<subfield>',
    'schema should document error path format'
  );
});

test('baseline sample conforms to schema', () => {
  const result = validateDreCore(clone(baselineSample));

  assert.equal(result.valid, true);
  assert.deepEqual(result.errors, []);
});

test('missing periodo yields required-field error with root path', () => {
  const sample = clone(baselineSample);
  delete sample.periodo;

  const result = validateDreCore(sample);

  assert.equal(result.valid, false);
  assert.deepEqual(result.errors[0], {
    path: 'root.periodo',
    error: 'required',
    expected: 'string',
    got: undefined,
  });
});

test('invalid grupo enumerations report enum violation with index in path', () => {
  const sample = clone(baselineSample);
  sample.porConta[0].grupo = 'foo';

  const result = validateDreCore(sample);

  assert.equal(result.valid, false);
  assert.deepEqual(result.errors[0], {
    path: 'root.porConta[0].grupo',
    error: 'enum',
    expected: 'receita|deducao|custo|despesa|imposto|outras',
    got: 'foo',
  });
});

test('valor must be string or number and reports type mismatch path', () => {
  const sample = clone(baselineSample);
  sample.porConta[1].valor = { invalid: true };

  const result = validateDreCore(sample);

  assert.equal(result.valid, false);
  assert.deepEqual(result.errors[0], {
    path: 'root.porConta[1].valor',
    error: 'type',
    expected: 'string|number',
    got: 'object',
  });
});

test('validatePayload returns ok true when sample is valid', () => {
  const outcome = validatePayload(clone(baselineSample));

  assert.equal(outcome.ok, true);
  assert.deepEqual(outcome.value, baselineSample);
});

test('validatePayload aggregates violations into 400 response structure', () => {
  const sample = clone(baselineSample);
  delete sample.periodo;
  sample.porConta[0].grupo = 'foo';

  const outcome = validatePayload(sample);

  assert.equal(outcome.ok, false);
  assert.equal(outcome.error.statusCode, 400);
  assert.deepEqual(outcome.error.body, {
    code: 'VALIDATION_ERROR',
    message: 'Invalid dre.json',
    details: [
      {
        path: 'root.periodo',
        error: 'required',
        expected: 'string',
        got: undefined,
      },
      {
        path: 'root.porConta[0].grupo',
        error: 'enum',
        expected: 'receita|deducao|custo|despesa|imposto|outras',
        got: 'foo',
      },
    ],
    hint: 'Corrija os campos indicados e reenvie',
  });
});
