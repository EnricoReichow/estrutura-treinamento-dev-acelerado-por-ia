const ROUNDING_POLICY = 'half-up-2dp';

const isFiniteNumber = (value) => typeof value === 'number' && Number.isFinite(value);

const toCents = (value) => {
  if (!isFiniteNumber(value)) {
    return null;
  }

  return BigInt(Math.round(value * 100));
};

const halfUpPercent = (numeratorCents, denominatorCents) => {
  if (denominatorCents === 0n) {
    return null;
  }

  const scaled = numeratorCents * 10000n;
  let quotient = scaled / denominatorCents;
  const remainder = scaled % denominatorCents;

  const denominatorAbs = denominatorCents >= 0n ? denominatorCents : -denominatorCents;
  const remainderAbs = remainder >= 0n ? remainder : -remainder;
  const sign = numeratorCents >= 0n ? 1n : -1n;

  if (remainderAbs * 2n >= denominatorAbs) {
    quotient += sign;
  }

  return Number(quotient) / 100;
};

function calculateMargins(totais = {}) {
  const receitaLiquida = isFiniteNumber(totais.receitaLiquida) ? totais.receitaLiquida : null;
  const lucroBruto = isFiniteNumber(totais.lucroBruto) ? totais.lucroBruto : null;
  const resultadoLiquido = isFiniteNumber(totais.resultadoLiquido) ? totais.resultadoLiquido : null;

  const denominadorCents = receitaLiquida !== null ? toCents(receitaLiquida) : null;

  const margem = {
    margemBruta: null,
    margemLiquida: null,
  };

  const availability = {
    margemBruta: false,
    margemLiquida: false,
  };

  if (denominadorCents !== null && denominadorCents > 0n) {
    if (lucroBruto !== null) {
      const lucroBrutoCents = toCents(lucroBruto);
      if (lucroBrutoCents !== null) {
        margem.margemBruta = halfUpPercent(lucroBrutoCents, denominadorCents);
        availability.margemBruta = true;
      }
    }

    if (resultadoLiquido !== null) {
      const resultadoLiquidoCents = toCents(resultadoLiquido);
      if (resultadoLiquidoCents !== null) {
        margem.margemLiquida = halfUpPercent(resultadoLiquidoCents, denominadorCents);
        availability.margemLiquida = true;
      }
    }
  }

  return {
    margem,
    meta: {
      rounding: ROUNDING_POLICY,
      denominators: {
        receitaLiquida,
      },
      numerators: {
        margemBruta: lucroBruto,
        margemLiquida: resultadoLiquido,
      },
      availability,
    },
  };
}

module.exports = {
  calculateMargins,
  ROUNDING_POLICY,
};
