function validateAffineInput(text, a, b) {
  if (typeof text !== 'string') {
    throw new TypeError('Text must be a string.');
  }

  if (!Number.isInteger(a) || a < 0 || a > 25) {
    throw new RangeError('a must be an integer between 0 and 25.');
  }

  if (a % 2 === 0 || a === 13) {
    throw new RangeError(
      'a must be coprime with 26. Use 1, 3, 5, 7, 9, 11, 15, 17, 19, 21, 23, or 25.',
    );
  }

  if (!Number.isInteger(b) || b < 0 || b > 25) {
    throw new RangeError('b must be an integer between 0 and 25.');
  }
}

function modularInverse(a) {
  for (let inverse = 1; inverse < 26; inverse++) {
    if ((a * inverse) % 26 === 1) {
      return inverse;
    }
  }

  throw new RangeError('a has no modular inverse modulo 26.');
}

async function affineEncrypt(text, a, b) {
  validateAffineInput(text, a, b);

  const alphabet = 'abcdefghijklmnopqrstuvwxyz';
  const uppercaseAlphabet = alphabet.toUpperCase();
  let cipherText = '';

  for (let i = 0; i < text.length; i++) {
    const letters = text[i] >= 'A' && text[i] <= 'Z' ? uppercaseAlphabet : alphabet;
    const index = letters.indexOf(text[i]);

    if (index === -1) {
      cipherText += text[i];
      continue;
    }

    const shiftedIndex = (a * index + b) % 26;
    cipherText += letters[shiftedIndex];
  }

  return cipherText;
}

async function affineDecrypt(cipherText, a, b) {
  validateAffineInput(cipherText, a, b);

  const alphabet = 'abcdefghijklmnopqrstuvwxyz';
  const uppercaseAlphabet = alphabet.toUpperCase();
  const inverse = modularInverse(a);
  let text = '';

  for (let i = 0; i < cipherText.length; i++) {
    const letters = cipherText[i] >= 'A' && cipherText[i] <= 'Z' ? uppercaseAlphabet : alphabet;
    const index = letters.indexOf(cipherText[i]);

    if (index === -1) {
      text += cipherText[i];
      continue;
    }

    const shiftedIndex = (((inverse * (index - b)) % 26) + 26) % 26;
    text += letters[shiftedIndex];
  }

  return text;
}

module.exports = { affineEncrypt, affineDecrypt };
