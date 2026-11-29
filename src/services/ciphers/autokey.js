function transformAutokey(text, key, decrypting) {
  if (typeof text !== 'string') {
    throw new TypeError('Text must be a string.');
  }
  if (typeof key !== 'string' || !/^[a-z]+$/i.test(key)) {
    throw new TypeError('Keyword must contain one or more letters only (A-Z).');
  }

  const alphabet = 'abcdefghijklmnopqrstuvwxyz';
  const uppercaseAlphabet = alphabet.toUpperCase();
  const keyStream = Array.from(key.toLowerCase(), (letter) => letter.charCodeAt(0) - 97);
  const result = [];
  let keyIndex = 0;

  for (const character of text) {
    const letters = character >= 'A' && character <= 'Z' ? uppercaseAlphabet : alphabet;
    const index = letters.indexOf(character);
    if (index === -1) {
      result.push(character);
      continue;
    }

    const shift = keyStream[keyIndex];
    const shiftedIndex = (index + (decrypting ? -shift : shift) + 26) % 26;
    result.push(letters[shiftedIndex]);

    // Extend the keyword with plaintext, recovered one letter at a time when decrypting.
    keyStream.push(decrypting ? shiftedIndex : index);
    keyIndex++;
  }

  return result.join('');
}

async function autokeyEncrypt(text, key) {
  return transformAutokey(text, key, false);
}

async function autokeyDecrypt(cipherText, key) {
  return transformAutokey(cipherText, key, true);
}

module.exports = { autokeyEncrypt, autokeyDecrypt };
