function validateRailFenceInput(text, rails) {
  if (typeof text !== 'string') {
    throw new TypeError('Text must be a string.');
  }

  if (!Number.isSafeInteger(rails) || rails < 2) {
    throw new RangeError('Rails must be a safe whole number of at least 2.');
  }
}

function getRailAtPosition(position, rails) {
  // For three rails the repeating path is 0, 1, 2, 1.
  const cycleLength = 2 * (rails - 1);
  const positionInCycle = position % cycleLength;
  return Math.min(positionInCycle, cycleLength - positionInCycle);
}

function createRailOffsets(length, rails) {
  const counts = new Array(rails).fill(0);
  for (let i = 0; i < length; i++) {
    counts[getRailAtPosition(i, rails)]++;
  }

  // Each offset is where that rail starts in the row-by-row ciphertext.
  const offsets = [];
  let start = 0;
  for (let rail = 0; rail < rails; rail++) {
    offsets.push(start);
    start += counts[rail];
  }

  return offsets;
}

async function railFenceEncrypt(text, rails) {
  validateRailFenceInput(text, rails);

  // Match the examples by keeping letters only, preserving their case.
  const plaintext = text.replace(/[^a-z]/gi, '');
  if (rails >= plaintext.length) return plaintext;

  const offsets = createRailOffsets(plaintext.length, rails);
  const ciphertext = new Array(plaintext.length);
  for (let i = 0; i < plaintext.length; i++) {
    const rail = getRailAtPosition(i, rails);
    ciphertext[offsets[rail]] = plaintext[i];
    offsets[rail]++;
  }

  return ciphertext.join('');
}

async function railFenceDecrypt(cipherText, rails) {
  validateRailFenceInput(cipherText, rails);

  const ciphertext = cipherText.replace(/[^a-z]/gi, '');
  if (rails >= ciphertext.length) return ciphertext;

  // Counting the real path handles an incomplete final cycle without padding.
  const offsets = createRailOffsets(ciphertext.length, rails);
  const plaintext = new Array(ciphertext.length);
  for (let i = 0; i < ciphertext.length; i++) {
    const rail = getRailAtPosition(i, rails);
    plaintext[i] = ciphertext[offsets[rail]];
    offsets[rail]++;
  }

  return plaintext.join('');
}

module.exports = { railFenceEncrypt, railFenceDecrypt };
