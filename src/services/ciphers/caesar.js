function validateCaesarInput(text, s) {
  if (typeof text !== 'string') {
    throw new TypeError('Text must be a string.');
  }

  if (!Number.isSafeInteger(s)) {
    throw new TypeError('Shift must be a safe integer.');
  }
}

async function caesarEncrypt(text, s) {
  validateCaesarInput(text, s);

  const alphabet = 'abcdefghijklmnopqrstuvwxyz';
  const uppercaseAlphabet = alphabet.toUpperCase();
  const shift = ((s % 26) + 26) % 26;
  let cipherText = '';

  for (let i = 0; i < text.length; i++) {
    const letters = text[i] >= 'A' && text[i] <= 'Z' ? uppercaseAlphabet : alphabet;
    const index = letters.indexOf(text[i]);

    if (index === -1) {
      cipherText += text[i];
      continue;
    }

    const shiftedIndex = (((index + shift) % 26) + 26) % 26;

    cipherText += letters[shiftedIndex];
  }

  return cipherText;
}

async function caesarDecrypt(cipherText, s) {
  validateCaesarInput(cipherText, s);

  const alphabet = 'abcdefghijklmnopqrstuvwxyz';
  const uppercaseAlphabet = alphabet.toUpperCase();
  const shift = ((s % 26) + 26) % 26;
  let text = '';

  for (let i = 0; i < cipherText.length; i++) {
    const letters = cipherText[i] >= 'A' && cipherText[i] <= 'Z' ? uppercaseAlphabet : alphabet;
    const index = letters.indexOf(cipherText[i]);

    if (index === -1) {
      text += cipherText[i];
      continue;
    }

    const shiftedIndex = (((index - shift) % 26) + 26) % 26;

    text += letters[shiftedIndex];
  }

  return text;
}

module.exports = { caesarEncrypt, caesarDecrypt };
