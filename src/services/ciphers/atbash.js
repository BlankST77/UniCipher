function validateAtbashInput(text) {
  if (typeof text !== 'string') {
    throw new TypeError('Text must be a string.');
  }
}

async function atbashEncrypt(text) {
  validateAtbashInput(text);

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

    // Affine with a = 25 and b = 25 simplifies to 25 - index.
    const shiftedIndex = 25 - index;
    cipherText += letters[shiftedIndex];
  }

  return cipherText;
}

async function atbashDecrypt(cipherText) {
  // Reversing the alphabet twice restores the original message.
  return atbashEncrypt(cipherText);
}

module.exports = { atbashEncrypt, atbashDecrypt };
