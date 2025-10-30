const GROUP_KEYS = {
  receita: 'receita',
  deducao: 'deducao',
  custo: 'custo',
  despesa: 'despesa',
  imposto: 'imposto',
  outras: 'outras',
};

const CORE_TOTAL_KEYS = [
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
];

const sumByGroup = (entries) => {
  const initial = {
    [GROUP_KEYS.receita]: 0,
    [GROUP_KEYS.deducao]: 0,
    [GROUP_KEYS.custo]: 0,
    [GROUP_KEYS.despesa]: 0,
    [GROUP_KEYS.imposto]: 0,
    [GROUP_KEYS.outras]: 0,
  };

  return entries.reduce((acc, entry) => {
    const { grupo, valor } = entry;
    if (!Object.prototype.hasOwnProperty.call(acc, grupo)) {
      return acc;
    }

    acc[grupo] += valor;
    return acc;
  }, initial);
};

const positive = (value) => Math.abs(value);

const buildTotals = (groupSums, existingTotalKeys) => {
  const receitaBruta = groupSums[GROUP_KEYS.receita];
  const deducoes = positive(groupSums[GROUP_KEYS.deducao]);
  const custoProdutosServicos = positive(groupSums[GROUP_KEYS.custo]);
  const despesasOperacionais = positive(groupSums[GROUP_KEYS.despesa]);
  const impostoRenda = positive(groupSums[GROUP_KEYS.imposto]);
  const outrasReceitasDespesas = groupSums[GROUP_KEYS.outras];

  const receitaLiquida = receitaBruta - deducoes;
  const lucroBruto = receitaLiquida - custoProdutosServicos;
  const resultadoOperacional = lucroBruto - despesasOperacionais;
  const resultadoAntesIR = resultadoOperacional + outrasReceitasDespesas;
  const resultadoLiquido = resultadoAntesIR - impostoRenda;

  const computedTotals = {
    receitaBruta,
    deducoes,
    receitaLiquida,
    custoProdutosServicos,
    lucroBruto,
    despesasOperacionais,
    resultadoOperacional,
    outrasReceitasDespesas,
    resultadoAntesIR,
    impostoRenda,
    resultadoLiquido,
  };

  const extras = {};
  existingTotalKeys.forEach((key) => {
    if (!Object.prototype.hasOwnProperty.call(computedTotals, key)) {
      extras[key] = null;
    }
  });

  return {
    computedTotals,
    extrasKeys: Object.keys(extras),
  };
};

function recalculateTotals(entries, existingTotals = {}) {
  if (!Array.isArray(entries)) {
    throw new TypeError('Expected normalized porConta array');
  }

  const groupSums = sumByGroup(entries);
  const { computedTotals, extrasKeys } = buildTotals(groupSums, Object.keys(existingTotals));

  const extras = extrasKeys.reduce((acc, key) => {
    acc[key] = existingTotals[key];
    return acc;
  }, {});

  return {
    totais: {
      ...extras,
      ...computedTotals,
    },
    meta: {
      groupSums,
      recomputedKeys: CORE_TOTAL_KEYS,
    },
  };
}

module.exports = {
  recalculateTotals,
  GROUP_KEYS,
  CORE_TOTAL_KEYS,
};
