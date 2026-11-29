function modulo26(value) {
  return ((value % 26) + 26) % 26;
}

function determinant(matrix) {
  if (matrix.length === 2) {
    const [[a, b], [c, d]] = matrix;
    return a * d - b * c;
  }

  const [[a, b, c], [d, e, f], [g, h, i]] = matrix;
  return a * (e * i - f * h) - b * (d * i - f * g) + c * (d * h - e * g);
}

function validateHillInput(text, key) {
  if (typeof text !== 'string') {
    throw new TypeError('Text must be a string.');
  }

  if (typeof key !== 'string') {
    throw new TypeError('Hill key must be a string of letters or separated numbers.');
  }

  const compactKey = key.replace(/\s/g, '');
  let values;
  if (/^[a-z]+$/i.test(compactKey)) {
    values = Array.from(compactKey.toUpperCase(), (letter) => letter.charCodeAt(0) - 65);
  } else if (/^\d+(?:[\s,;]+\d+)*$/.test(key.trim())) {
    values = key
      .trim()
      .split(/[\s,;]+/)
      .map(Number);
  } else {
    throw new TypeError('Use letters A-Z or whole numbers separated by spaces or commas.');
  }

  if (values.length !== 4 && values.length !== 9) {
    throw new RangeError('Hill key must contain exactly 4 or 9 values.');
  }

  if (values.some((value) => !Number.isInteger(value) || value < 0 || value > 25)) {
    throw new RangeError('Hill key numbers must be integers between 0 and 25.');
  }

  // Fill the key matrix row by row, with A = 0 through Z = 25.
  const size = Math.sqrt(values.length);
  const matrix = [];
  for (let i = 0; i < values.length; i += size) {
    matrix.push(values.slice(i, i + size));
  }
  const det = modulo26(determinant(matrix));
  if (det % 2 === 0 || det % 13 === 0) {
    throw new RangeError('Key matrix must be invertible modulo 26 (determinant coprime with 26).');
  }

  return matrix;
}

function modularInverse(value) {
  for (let inverse = 1; inverse < 26; inverse++) {
    if ((value * inverse) % 26 === 1) return inverse;
  }
  throw new RangeError('Key matrix has no inverse modulo 26.');
}

function inverseMatrix(matrix) {
  const inverseDeterminant = modularInverse(modulo26(determinant(matrix)));
  let adjugate;

  // Direct formulas cover the two supported matrix sizes.
  if (matrix.length === 2) {
    const [[a, b], [c, d]] = matrix;
    adjugate = [
      [d, -b],
      [-c, a],
    ];
  } else {
    const [[a, b, c], [d, e, f], [g, h, i]] = matrix;
    adjugate = [
      [e * i - f * h, c * h - b * i, b * f - c * e],
      [f * g - d * i, a * i - c * g, c * d - a * f],
      [d * h - e * g, b * g - a * h, a * e - b * d],
    ];
  }

  return adjugate.map((row) => row.map((value) => modulo26(value * inverseDeterminant)));
}

function transformBlocks(text, matrix) {
  const size = matrix.length;
  const result = new Array(text.length);

  for (let offset = 0; offset < text.length; offset += size) {
    for (let row = 0; row < size; row++) {
      let sum = 0;
      for (let column = 0; column < size; column++) {
        sum += matrix[row][column] * (text.charCodeAt(offset + column) - 65);
      }
      result[offset + row] = String.fromCharCode(65 + modulo26(sum));
    }
  }

  return result.join('');
}

async function hillEncrypt(text, key) {
  const matrix = validateHillInput(text, key);
  const plaintext = text.replace(/[^a-z]/gi, '').toUpperCase();
  const size = matrix.length;
  const padding = (size - (plaintext.length % size)) % size;

  return transformBlocks(plaintext + 'X'.repeat(padding), matrix);
}

async function hillDecrypt(cipherText, key) {
  const matrix = validateHillInput(cipherText, key);
  const ciphertext = cipherText.replace(/[^a-z]/gi, '').toUpperCase();
  if (ciphertext.length % matrix.length !== 0) {
    throw new RangeError(`Ciphertext must contain complete blocks of ${matrix.length} letters.`);
  }

  // Keep padding: a trailing X may be part of the original message.
  return transformBlocks(ciphertext, inverseMatrix(matrix));
}

module.exports = { hillEncrypt, hillDecrypt };
