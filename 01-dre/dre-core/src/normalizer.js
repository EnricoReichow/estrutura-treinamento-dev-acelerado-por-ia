const SOURCES = {
  BR: 'localeBR',
  US: 'localeUS',
  NUMERIC: 'numeric',
};

const stripNonDigits = (value) => value.replace(/[^\d]/g, '');

const detectDecimalSeparator = (value) => {
  const lastComma = value.lastIndexOf(',');
  const lastDot = value.lastIndexOf('.');

  if (lastComma !== -1 && lastDot !== -1) {
    return lastComma > lastDot ? ',' : '.';
  }

  if (lastComma !== -1) {
    return ',';
  }

  if (lastDot !== -1) {
    return '.';
  }

  return null;
};

const toCents = (integerPart, fractionPart) => {
  const intPart = integerPart.length ? integerPart : '0';
  const fraction = (fractionPart || '').padEnd(3, '0');
  const roundingDigit = Number(fraction[2] || '0');
  const baseFraction = fraction.slice(0, 2);

  let centsAsString = `${intPart}${baseFraction}`;
  if (centsAsString === '') {
    centsAsString = '0';
  }

  let cents = BigInt(centsAsString);

  if (roundingDigit >= 5) {
    cents += 1n;
  }

  return cents;
};

const sanitizeAndDetect = (raw, forcedSource) => {
  let value = String(raw).trim();
  if (value.length === 0) {
    throw new Error('Empty monetary value');
  }

  let sign = 1;
  if (value.startsWith('-')) {
    sign = -1;
    value = value.slice(1).trim();
  } else if (value.startsWith('+')) {
    value = value.slice(1).trim();
  }

  let hasBRSymbol = false;
  if (/^R\$/i.test(value)) {
    hasBRSymbol = true;
    value = value.replace(/^R\$\s*/i, '');
  }

  value = value.trim();
  if (value.startsWith('-')) {
    sign *= -1;
    value = value.slice(1).trim();
  } else if (value.startsWith('+')) {
    value = value.slice(1).trim();
  }

  value = value.replace(/\s+/g, '');

  const decimalSeparator = detectDecimalSeparator(value);
  let integerPart = value;
  let fractionPart = '';

  if (decimalSeparator) {
    const idx = value.lastIndexOf(decimalSeparator);
    integerPart = value.slice(0, idx);
    fractionPart = value.slice(idx + 1);
  }

  const thousandsSeparator =
    decimalSeparator === ','
      ? '.'
      : decimalSeparator === '.'
      ? ','
      : null;

  if (thousandsSeparator) {
    const pattern = new RegExp(`\\${thousandsSeparator}`, 'g');
    integerPart = integerPart.replace(pattern, '');
  }

  integerPart = stripNonDigits(integerPart);
  fractionPart = stripNonDigits(fractionPart);

  const cents = toCents(integerPart, fractionPart);
  let signedCents = cents;
  if (sign === -1) {
    signedCents = -signedCents;
  }

  const numericValue = Number(signedCents) / 100;

  const source =
    forcedSource ??
    (hasBRSymbol || decimalSeparator === ','
      ? SOURCES.BR
      : decimalSeparator === '.'
      ? SOURCES.US
      : SOURCES.NUMERIC);

  return { value: numericValue, source };
};

function normalizeMonetaryValue(input) {
  if (typeof input === 'number') {
    return sanitizeAndDetect(input.toString(), SOURCES.NUMERIC);
  }

  if (typeof input === 'string') {
    return sanitizeAndDetect(input);
  }

  throw new TypeError('Expected monetary value to be string or number');
}

function normalizePorConta(entries) {
  if (!Array.isArray(entries)) {
    throw new TypeError('Expected porConta to be an array');
  }

  const normalization = {
    [SOURCES.BR]: 0,
    [SOURCES.US]: 0,
    [SOURCES.NUMERIC]: 0,
  };

  const porConta = entries.map((entry) => {
    const { value, source } = normalizeMonetaryValue(entry.valor);

    if (!Object.prototype.hasOwnProperty.call(normalization, source)) {
      normalization[source] = 0;
    }
    normalization[source] += 1;

    return {
      ...entry,
      valor: value,
    };
  });

  return {
    porConta,
    normalization,
  };
}

module.exports = {
  normalizeMonetaryValue,
  normalizePorConta,
};
