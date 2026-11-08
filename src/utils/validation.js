const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const cleanText = (value) => (typeof value === 'string' ? value.trim() : '');
const isUuid = (value) => typeof value === 'string' && UUID_PATTERN.test(value);
const isAlgorithmId = (value) =>
  ['string', 'number'].includes(typeof value) &&
  /^\d+$/.test(String(value)) &&
  Number(value) > 0 &&
  Number(value) <= 32767;

module.exports = { cleanText, isAlgorithmId, isUuid };
