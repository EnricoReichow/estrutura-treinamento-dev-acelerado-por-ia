const schema = require('./schema');

const ROOT_REQUIRED = schema.schema.required;
const ACCOUNT_REQUIRED = schema.schema.$defs.account.required;
const GROUP_ENUM = schema.schema.$defs.account.properties.grupo.enum;
const TOTAL_NUMBER_PROPERTIES = Object.keys(schema.schema.properties.totais.properties);

const periodoPattern = new RegExp(schema.schema.properties.periodo.pattern);
const moedaPattern = new RegExp(schema.schema.properties.moeda.pattern);

const VALIDATION_ERROR_CODE = 'VALIDATION_ERROR';
const VALIDATION_ERROR_MESSAGE = 'Invalid dre.json';
const VALIDATION_ERROR_HINT = 'Corrija os campos indicados e reenvie';

const formatPath = (...segments) => {
  return segments.reduce((acc, segment) => {
    if (typeof segment === 'number') {
      return `${acc}[${segment}]`;
    }

    return `${acc}.${segment}`;
  }, 'root');
};

const isObject = (value) =>
  value !== null && typeof value === 'object' && !Array.isArray(value);

const typeofFor = (value) => {
  if (Array.isArray(value)) {
    return 'array';
  }

  if (value === null) {
    return 'null';
  }

  return typeof value;
};

const pushError = (errors, pathSegments, error, expected, got) => {
  errors.push({
    path: formatPath(...pathSegments),
    error,
    expected,
    got,
  });
};

const validateRootShape = (payload, errors) => {
  ROOT_REQUIRED.forEach((field) => {
    if (!Object.prototype.hasOwnProperty.call(payload, field)) {
      pushError(errors, [field], 'required', schema.schema.properties[field]?.type ?? 'value', undefined);
    }
  });
};

const validateSchemaVersion = (payload, errors) => {
  if (!Object.prototype.hasOwnProperty.call(payload, 'schemaVersion')) {
    return;
  }

  const value = payload.schemaVersion;

  if (!Number.isInteger(value)) {
    pushError(errors, ['schemaVersion'], 'type', 'integer', typeofFor(value));
    return;
  }

  const expectedVersion = schema.version;
  if (value !== expectedVersion) {
    pushError(errors, ['schemaVersion'], 'const', String(expectedVersion), String(value));
  }
};

const validatePeriodo = (payload, errors) => {
  if (!Object.prototype.hasOwnProperty.call(payload, 'periodo')) {
    return;
  }

  const value = payload.periodo;
  if (typeof value !== 'string') {
    pushError(errors, ['periodo'], 'type', 'string', typeofFor(value));
    return;
  }

  if (!periodoPattern.test(value)) {
    pushError(errors, ['periodo'], 'pattern', 'YYYY-MM', value);
  }
};

const validateMoeda = (payload, errors) => {
  if (!Object.prototype.hasOwnProperty.call(payload, 'moeda')) {
    return;
  }

  const value = payload.moeda;
  if (typeof value !== 'string') {
    pushError(errors, ['moeda'], 'type', 'string', typeofFor(value));
    return;
  }

  if (!moedaPattern.test(value)) {
    pushError(errors, ['moeda'], 'pattern', 'ISO-4217', value);
  }
};

const validateTotais = (payload, errors) => {
  if (!Object.prototype.hasOwnProperty.call(payload, 'totais')) {
    return;
  }

  const value = payload.totais;
  if (!isObject(value)) {
    pushError(errors, ['totais'], 'type', 'object', typeofFor(value));
    return;
  }

  TOTAL_NUMBER_PROPERTIES.forEach((prop) => {
    if (!Object.prototype.hasOwnProperty.call(value, prop)) {
      return;
    }

    if (typeof value[prop] !== 'number') {
      pushError(errors, ['totais', prop], 'type', 'number', typeofFor(value[prop]));
    }
  });
};

const validatePorConta = (payload, errors) => {
  if (!Object.prototype.hasOwnProperty.call(payload, 'porConta')) {
    return;
  }

  const value = payload.porConta;

  if (!Array.isArray(value)) {
    pushError(errors, ['porConta'], 'type', 'array', typeofFor(value));
    return;
  }

  value.forEach((entry, index) => {
    if (!isObject(entry)) {
      pushError(errors, ['porConta', index], 'type', 'object', typeofFor(entry));
      return;
    }

    ACCOUNT_REQUIRED.forEach((field) => {
      if (!Object.prototype.hasOwnProperty.call(entry, field)) {
        pushError(errors, ['porConta', index, field], 'required', 'value', undefined);
      }
    });

    if (Object.prototype.hasOwnProperty.call(entry, 'id') && typeof entry.id !== 'string') {
      pushError(errors, ['porConta', index, 'id'], 'type', 'string', typeofFor(entry.id));
    }

    if (
      typeof entry.id === 'string' &&
      entry.id.trim().length === 0
    ) {
      pushError(errors, ['porConta', index, 'id'], 'minLength', '>=1', entry.id);
    }

    if (Object.prototype.hasOwnProperty.call(entry, 'nome') && typeof entry.nome !== 'string') {
      pushError(errors, ['porConta', index, 'nome'], 'type', 'string', typeofFor(entry.nome));
    }

    if (
      typeof entry.nome === 'string' &&
      entry.nome.trim().length === 0
    ) {
      pushError(errors, ['porConta', index, 'nome'], 'minLength', '>=1', entry.nome);
    }

    if (
      Object.prototype.hasOwnProperty.call(entry, 'grupo') &&
      !GROUP_ENUM.includes(entry.grupo)
    ) {
      pushError(
        errors,
        ['porConta', index, 'grupo'],
        'enum',
        GROUP_ENUM.join('|'),
        entry.grupo
      );
    }

    if (Object.prototype.hasOwnProperty.call(entry, 'valor')) {
      const tipo = typeofFor(entry.valor);
      if (tipo !== 'number' && tipo !== 'string') {
        pushError(errors, ['porConta', index, 'valor'], 'type', 'string|number', tipo);
      }
    }
  });
};

const validateRootAdditionalProperties = (payload, errors) => {
  const allowed = new Set(Object.keys(schema.schema.properties));
  Object.keys(payload).forEach((key) => {
    if (!allowed.has(key)) {
      pushError(errors, [key], 'additionalProperties', 'not allowed', typeofFor(payload[key]));
    }
  });
};

function validateDreCore(payload) {
  const errors = [];

  if (!isObject(payload)) {
    pushError(errors, [], 'type', 'object', typeofFor(payload));
    return { valid: false, errors };
  }

  validateRootShape(payload, errors);
  validateSchemaVersion(payload, errors);
  validatePeriodo(payload, errors);
  validateMoeda(payload, errors);
  validateTotais(payload, errors);
  validatePorConta(payload, errors);
  validateRootAdditionalProperties(payload, errors);

  return { valid: errors.length === 0, errors };
}

const buildValidationError = (errors) => ({
  statusCode: 400,
  body: {
    code: VALIDATION_ERROR_CODE,
    message: VALIDATION_ERROR_MESSAGE,
    details: errors.map((detail) => ({ ...detail })),
    hint: VALIDATION_ERROR_HINT,
  },
});

function validatePayload(payload) {
  const result = validateDreCore(payload);

  if (result.valid) {
    return {
      ok: true,
      value: payload,
    };
  }

  return {
    ok: false,
    error: buildValidationError(result.errors),
  };
}

module.exports = {
  validateDreCore,
  validatePayload,
  formatPath,
};
