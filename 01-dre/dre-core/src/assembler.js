const { validatePayload } = require('./validator');
const { normalizePorConta } = require('./normalizer');
const { recalculateTotals } = require('./calculator');
const { calculateMargins } = require('./margins');
const schema = require('./schema');

const defaultClock = {
  now: () => new Date(),
};

const resolveClock = (clock) => {
  if (clock && typeof clock.now === 'function') {
    const value = clock.now();
    if (value instanceof Date && !Number.isNaN(value.valueOf())) {
      return value;
    }
  }

  return defaultClock.now();
};

const deepClone = (value) => JSON.parse(JSON.stringify(value));

function buildDreCore(payload, options = {}) {
  const validation = validatePayload(payload);
  if (!validation.ok) {
    return validation;
  }

  const safePayload = deepClone(validation.value);
  const rawPorConta = Array.isArray(safePayload.porConta) ? safePayload.porConta : [];

  const normalizationResult = normalizePorConta(rawPorConta);
  const totalsResult = recalculateTotals(normalizationResult.porConta, safePayload.totais || {});
  const marginsResult = calculateMargins(totalsResult.totais);

  const processedAt = resolveClock(options.clock).toISOString();

  const output = {
    periodo: safePayload.periodo,
    moeda: safePayload.moeda,
    totais: totalsResult.totais,
    porConta: normalizationResult.porConta,
    margem: marginsResult.margem,
    meta: {
      schemaVersion: safePayload.schemaVersion ?? schema.version,
      processedAt,
      rounding: marginsResult.meta.rounding,
      normalization: normalizationResult.normalization,
      totals: {
        groupSums: totalsResult.meta.groupSums,
        recomputedKeys: totalsResult.meta.recomputedKeys,
      },
      margins: {
        availability: marginsResult.meta.availability,
        numerators: marginsResult.meta.numerators,
        denominators: marginsResult.meta.denominators,
      },
    },
  };

  return {
    ok: true,
    value: output,
  };
}

module.exports = {
  buildDreCore,
};
