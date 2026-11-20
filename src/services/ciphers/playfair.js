function validatePlayfairInput(text, key) {
  if (typeof text !== 'string') {
    throw new TypeError('Text must be a string.');
  }

  if (typeof key !== 'string' || !/^[a-z]+$/i.test(key)) {
    throw new TypeError('Keyword must contain one or more letters only (A-Z).');
  }
}

function normalizeText(text) {
  // I and J share one cell. Use J in the output to match the KEYWORD example.
  return text
    .replace(/[^a-z]/gi, '')
    .toUpperCase()
    .replace(/I/g, 'J');
}

function createKeySquare(key) {
  const alphabet = 'ABCDEFGHJKLMNOPQRSTUVWXYZ';
  let square = '';

  // The keyword comes first; repeated letters are included only once.
  for (const letter of normalizeText(key) + alphabet) {
    if (!square.includes(letter)) square += letter;
  }

  // Each consecutive group of five letters is one row of the square.
  return square;
}

function getFiller(letter) {
  // Q prevents an XX pair when the repeated or final letter is already X.
  return letter === 'X' ? 'Q' : 'X';
}

function preparePlaintext(text) {
  let preparedText = '';
  let index = 0;

  while (index < text.length) {
    const first = text[index];
    const second = text[index + 1];

    if (second === undefined || first === second) {
      preparedText += first + getFiller(first);
      // Keep the second repeated letter for the next pair: HELLO -> HE LX LO.
      index++;
    } else {
      preparedText += first + second;
      index += 2;
    }
  }

  return preparedText;
}

function transformPairs(text, square, direction) {
  let result = '';

  for (let i = 0; i < text.length; i += 2) {
    const firstIndex = square.indexOf(text[i]);
    const secondIndex = square.indexOf(text[i + 1]);
    const firstRow = Math.floor(firstIndex / 5);
    const firstColumn = firstIndex % 5;
    const secondRow = Math.floor(secondIndex / 5);
    const secondColumn = secondIndex % 5;

    if (firstRow === secondRow) {
      // Same row: move right for encryption, left for decryption, wrapping at the edge.
      result += square[firstRow * 5 + ((firstColumn + direction + 5) % 5)];
      result += square[secondRow * 5 + ((secondColumn + direction + 5) % 5)];
    } else if (firstColumn === secondColumn) {
      // Same column: move down for encryption and up for decryption.
      result += square[((firstRow + direction + 5) % 5) * 5 + firstColumn];
      result += square[((secondRow + direction + 5) % 5) * 5 + secondColumn];
    } else {
      // Rectangle: keep each letter's row and take the other letter's column.
      result += square[firstRow * 5 + secondColumn];
      result += square[secondRow * 5 + firstColumn];
    }
  }

  return result;
}

function removeFillers(text) {
  let plaintext = '';

  for (let i = 0; i < text.length; i += 2) {
    const first = text[i];
    const second = text[i + 1];
    const isFiller = second === getFiller(first);
    const separatesRepeatedLetters = text[i + 2] === first;
    const isLastPair = i + 2 === text.length;

    plaintext += first;
    // Cleanup is ambiguous: an original X (or Q after X) can look like padding.
    if (!isFiller || (!separatesRepeatedLetters && !isLastPair)) {
      plaintext += second;
    }
  }

  return plaintext;
}

async function playfairEncrypt(text, key) {
  validatePlayfairInput(text, key);

  const square = createKeySquare(key);
  const preparedText = preparePlaintext(normalizeText(text));
  return transformPairs(preparedText, square, 1);
}

async function playfairDecrypt(cipherText, key) {
  validatePlayfairInput(cipherText, key);

  const normalizedText = normalizeText(cipherText);
  if (normalizedText.length % 2 !== 0) {
    throw new RangeError('Playfair ciphertext must contain an even number of letters.');
  }

  const square = createKeySquare(key);
  const plaintext = transformPairs(normalizedText, square, -1);
  return removeFillers(plaintext);
}

module.exports = { playfairEncrypt, playfairDecrypt };
