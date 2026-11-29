function transformColumnar(text, key, decrypting) {
  if (typeof text !== 'string') {
    throw new TypeError('Text must be a string.');
  }
  if (typeof key !== 'string' || !/^[a-z]+$/i.test(key)) {
    throw new TypeError('Keyword must contain one or more letters only (A-Z).');
  }
  if (key.length > 128) {
    throw new RangeError('Columnar keyword must contain at most 128 letters.');
  }

  const keyword = key.toUpperCase();
  const columns = keyword.length;
  const characters = Array.from(text);
  if (decrypting && characters.length % columns !== 0) {
    throw new RangeError('Ciphertext length must be a multiple of the keyword length.');
  }

  // Sort column indices, keeping repeated letters in their original order.
  const order = Array.from({ length: columns }, (_, index) => index);
  order.sort((a, b) => keyword.charCodeAt(a) - keyword.charCodeAt(b) || a - b);

  const length = decrypting ? characters.length : Math.ceil(characters.length / columns) * columns;
  const result = new Array(length);
  let position = 0;

  for (const column of order) {
    for (let index = column; index < length; index += columns) {
      if (decrypting) result[index] = characters[position++];
      else result[position++] = characters[index] ?? '_';
    }
  }

  const message = result.join('');
  // Only trailing underscores are padding; keep underscores inside the message.
  return decrypting ? message.replace(/_+$/, '') : message;
}

async function columnarEncrypt(text, key) {
  return transformColumnar(text, key, false);
}

async function columnarDecrypt(cipherText, key) {
  return transformColumnar(cipherText, key, true);
}

module.exports = { columnarEncrypt, columnarDecrypt };
