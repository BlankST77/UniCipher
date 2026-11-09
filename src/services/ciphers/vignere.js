async function vigEncrypt(text, key) {
  if (typeof text !== 'string') {
    throw new TypeError('Text must be a string.');
  }

  if (typeof key !== 'string' || !/^[a-z]+$/i.test(key)) {
    throw new Error('Key must contain one or more letters only.');
  }

  const alphabet = 'abcdefghijklmnopqrstuvwxyz';
  const uppercaseAlphabet = alphabet.toUpperCase();
  const keyword = key.toLowerCase();
  let cipherText = '';
  let keyIndex = 0;

  for (let i = 0; i < text.length; i++) {
    const letters = text[i] >= 'A' && text[i] <= 'Z' ? uppercaseAlphabet : alphabet;
    const index = letters.indexOf(text[i]);

    if (index === -1) {
      cipherText += text[i];
      continue;
    }

    const shift = alphabet.indexOf(keyword[keyIndex % keyword.length]);
    const shiftedIndex = (((index + shift) % 26) + 26) % 26;

    cipherText += letters[shiftedIndex];
    keyIndex++;
  }

  return cipherText;
}

async function vigDecrypt(cipherText, key) {
  if (typeof cipherText !== 'string') {
    throw new TypeError('Ciphertext must be a string.');
  }

  if (typeof key !== 'string' || !/^[a-z]+$/i.test(key)) {
    throw new Error('Key must contain one or more letters only.');
  }

  const alphabet = 'abcdefghijklmnopqrstuvwxyz';
  const uppercaseAlphabet = alphabet.toUpperCase();
  const keyword = key.toLowerCase();
  let text = '';
  let keyIndex = 0;

  for (let i = 0; i < cipherText.length; i++) {
    const letters = cipherText[i] >= 'A' && cipherText[i] <= 'Z' ? uppercaseAlphabet : alphabet;
    const index = letters.indexOf(cipherText[i]);

    if (index === -1) {
      text += cipherText[i];
      continue;
    }

    const shift = alphabet.indexOf(keyword[keyIndex % keyword.length]);
    const shiftedIndex = (((index - shift) % 26) + 26) % 26;

    text += letters[shiftedIndex];
    keyIndex++;
  }

  return text;
}

module.exports = { vigEncrypt, vigDecrypt };
