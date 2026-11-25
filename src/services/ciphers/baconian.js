function validateBaconianInput(text, variant, format) {
  if (typeof text !== 'string') {
    throw new TypeError('Text must be a string.');
  }

  if (variant !== 24 && variant !== 26) {
    throw new RangeError('Baconian alphabet must contain 24 or 26 letters.');
  }

  if (format !== 'ab' && format !== 'binary') {
    throw new TypeError('Baconian format must be ab or binary.');
  }
}

function getAlphabet(variant) {
  // The original alphabet shares codes for I/J and U/V.
  return variant === 24 ? 'ABCDEFGHIKLMNOPQRSTUWXYZ' : 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
}

async function baconianEncrypt(text, variant = 26, format = 'ab') {
  validateBaconianInput(text, variant, format);

  const alphabet = getAlphabet(variant);
  let plaintext = text.replace(/[^a-z]/gi, '').toUpperCase();
  if (variant === 24) plaintext = plaintext.replace(/J/g, 'I').replace(/V/g, 'U');

  const groups = [];
  for (let i = 0; i < plaintext.length; i++) {
    const index = alphabet.indexOf(plaintext[i]);
    const binary = index.toString(2).padStart(5, '0');
    // Each letter is five symbols: a = 0, b = 1.
    const code = format === 'ab' ? binary.replace(/0/g, 'a').replace(/1/g, 'b') : binary;
    groups.push(code);
  }

  return groups.join(' ');
}

async function baconianDecrypt(cipherText, variant = 26, format = 'ab') {
  validateBaconianInput(cipherText, variant, format);

  const alphabet = getAlphabet(variant);
  const symbols = cipherText.replace(/\s/g, '').toLowerCase();
  const validSymbols = format === 'ab' ? /^[ab]*$/ : /^[01]*$/;
  if (!validSymbols.test(symbols)) {
    throw new TypeError(
      format === 'ab'
        ? 'Baconian ciphertext must contain only a, b, and whitespace.'
        : 'Binary Baconian ciphertext must contain only 0, 1, and whitespace.',
    );
  }

  if (symbols.length % 5 !== 0) {
    throw new RangeError('Baconian ciphertext must contain complete groups of five symbols.');
  }

  let plaintext = '';
  for (let i = 0; i < symbols.length; i += 5) {
    const code = symbols.slice(i, i + 5);
    const binary = format === 'ab' ? code.replace(/a/g, '0').replace(/b/g, '1') : code;
    const index = Number.parseInt(binary, 2);
    if (index >= alphabet.length) {
      throw new RangeError(`The code ${code} is not valid in the ${variant}-letter alphabet.`);
    }
    plaintext += alphabet[index];
  }

  return plaintext;
}

module.exports = { baconianEncrypt, baconianDecrypt };
