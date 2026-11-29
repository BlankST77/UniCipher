'use strict';

const TYPING_DELAY = 350;
const LETTER_DELAY = 65;
const TARGET_CAROUSEL_FACES = 9;
const CIPHERTEXT_LIMITS = { Baconian: 300000, Hill: 50001, 'Columnar Transposition': 50127 };
const HILL_KEY_HELP = 'Letters A-Z or numbers 0-25 separated by spaces/commas. X padding is kept.';

const cipherDefinitions = [
  { name: 'Vigenere', label: 'Vigenère', controlsId: 'vigenere-controls' },
  { name: 'Caesar', label: 'Caesar', controlsId: 'caesar-controls' },
  { name: 'Affine', label: 'Affine', controlsId: 'affine-controls' },
  { name: 'Atbash', label: 'Atbash', controlsId: 'atbash-controls' },
  { name: 'Playfair', label: 'Playfair', controlsId: 'playfair-controls' },
  { name: 'Baconian', label: 'Baconian', controlsId: 'baconian-controls' },
  { name: 'Rail Fence', label: 'Rail Fence', controlsId: 'rail-fence-controls' },
  { name: 'Hill', label: 'Hill', controlsId: 'hill-controls' },
  { name: 'Autokey', label: 'Autokey', controlsId: 'autokey-controls' },
  { name: 'Columnar Transposition', label: 'Columnar', controlsId: 'columnar-controls' },
];

const carousel = document.querySelector('#cipher-carousel');
const scene = document.querySelector('#carousel-scene');
const roller = document.querySelector('#cipher-roller');
const previousButton = document.querySelector('#previous-cipher');
const nextButton = document.querySelector('#next-cipher');
const searchInput = document.querySelector('#cipher-search');
const searchResults = document.querySelector('#search-results');
const plaintext = document.querySelector('#plaintext');
const ciphertext = document.querySelector('#ciphertext');
const shiftInput = document.querySelector('#caesar-shift');
const keywordInput = document.querySelector('#vigenere-keyword');
const playfairKeywordInput = document.querySelector('#playfair-keyword');
const autokeyKeywordInput = document.querySelector('#autokey-keyword');
const columnarKeywordInput = document.querySelector('#columnar-keyword');
const affineAInput = document.querySelector('#affine-a');
const affineBInput = document.querySelector('#affine-b');
const baconianVariantInput = document.querySelector('#baconian-variant');
const baconianFormatInput = document.querySelector('#baconian-format');
const railFenceRailsInput = document.querySelector('#rail-fence-rails');
const hillKeyInput = document.querySelector('#hill-key');
const hillMatrix = document.querySelector('#hill-key-matrix');
const hillMatrixBody = hillMatrix.querySelector('tbody');
const hillKeyHelp = document.querySelector('#hill-key-help');
const operationButtons = document.querySelectorAll('[data-operation]');
const workspace = document.querySelector('#cipher-workspace');
const workspaceControls = document.querySelector('.workspace-controls');
const retryButton = document.querySelector('#retry-catalogue');
const themeButton = document.querySelector('#theme-toggle');
const cipherTitle = document.querySelector('#cipher-title');
const cipherWatermark = document.querySelector('#cipher-watermark');

let availableCiphers = [];
let selectedIndex = 0;
let radius = 0;
let theta = 0;
let pendingOperation = null;
let operationTimer = null;
let operationMode = 'encrypt';
let displayedCipherName = null;

function typeText(element, text) {
  element.replaceChildren();

  // Each letter occupies its final position and appears after the previous one.
  Array.from(text).forEach((character, index) => {
    const letter = document.createElement('span');
    letter.className = 'typewriter-character';
    letter.textContent = character;
    letter.style.setProperty('--character-delay', `${index * LETTER_DELAY}ms`);
    element.append(letter);
  });
}

function fitCipherWatermark() {
  if (!cipherWatermark.clientHeight || !cipherWatermark.clientWidth) return;

  const text = cipherWatermark.querySelector('.typewriter-text');
  const baseSize = Number.parseFloat(window.getComputedStyle(cipherWatermark).fontSize);
  text.style.fontSize = `${baseSize}px`;

  // Measure the full name, including letters waiting for their typing animation.
  const scale = Math.min(
    1,
    Math.max(1, cipherWatermark.clientHeight - 16) / text.scrollHeight,
    Math.max(1, cipherWatermark.clientWidth - 16) / text.scrollWidth,
  );
  text.style.fontSize = `${Math.max(1, Math.floor(baseSize * scale))}px`;
}

function animateCipherLabels(name) {
  if (displayedCipherName === name) return;
  displayedCipherName = name;

  // Screen readers receive the complete heading, rather than individual letters.
  cipherTitle.setAttribute('aria-label', `${name} Cipher`);
  typeText(cipherTitle.querySelector('.typewriter-text'), `${name} Cipher`);
  typeText(cipherWatermark.querySelector('.typewriter-text'), name);
  fitCipherWatermark();
}

function getSelectedCipher() {
  if (availableCiphers.length === 0) return null;
  const index =
    ((selectedIndex % availableCiphers.length) + availableCiphers.length) % availableCiphers.length;
  return availableCiphers[index];
}

function getSelectedCellIndex() {
  const count = carousel.children.length;
  return ((selectedIndex % count) + count) % count;
}

function selectCarouselCell(index) {
  const count = carousel.children.length;
  let distance = index - getSelectedCellIndex();
  if (distance > count / 2) distance -= count;
  if (distance < -count / 2) distance += count;

  if (distance === 0) {
    getMessageFields().source.focus();
    return;
  }

  selectedIndex += distance;
  updateSelectedCipher();
}

function setOperationBusy(busy) {
  workspace.setAttribute('aria-busy', String(busy));
}

function getMessageFields() {
  return operationMode === 'encrypt'
    ? { source: plaintext, output: ciphertext }
    : { source: ciphertext, output: plaintext };
}

function getOutputPlaceholder() {
  return operationMode === 'encrypt'
    ? 'Your encrypted message appears here…'
    : 'Your decrypted message appears here…';
}

function setOperationMode(mode) {
  if (mode === operationMode) return;
  operationMode = mode;
  const { source, output } = getMessageFields();

  // Move the real panels so visual order and keyboard order both follow the mode.
  workspace.insertBefore(source.closest('.message-panel'), workspaceControls);
  workspaceControls.after(output.closest('.message-panel'));
  source.readOnly = false;
  output.readOnly = true;
  source.placeholder =
    mode === 'encrypt' ? 'Type your message here…' : 'Type ciphertext to decrypt…';
  output.placeholder = getOutputPlaceholder();

  operationButtons.forEach((button) => {
    const selected = button.dataset.operation === mode;
    button.classList.toggle('is-active', selected);
    button.setAttribute('aria-pressed', String(selected));
  });

  updateLiveResult();
}

function cancelOperation() {
  if (operationTimer !== null) {
    window.clearTimeout(operationTimer);
    operationTimer = null;
  }
  if (pendingOperation) {
    pendingOperation.abort();
    pendingOperation = null;
  }
  setOperationBusy(false);
}

// Place rectangular faces around a vertical ring.
function positionCarouselCells() {
  const cellCount = carousel.children.length;
  if (cellCount === 0) return;

  theta = 360 / cellCount;
  radius = Math.round(carousel.offsetHeight / 2 / Math.tan(Math.PI / cellCount));

  Array.from(carousel.children).forEach((cell, index) => {
    cell.style.transform = `rotateX(${theta * index}deg) translateZ(${radius}px)`;
  });
  rotateCarousel();
}

function rotateCarousel() {
  carousel.style.transform = `translateZ(${-radius}px) rotateX(${-theta * selectedIndex}deg)`;
}

function updateSelectedCipher() {
  const cipher = getSelectedCipher();
  if (!cipher) return;

  const moveCellFocus = document.activeElement?.classList.contains('carousel__cell');
  cancelOperation();
  animateCipherLabels(cipher.label);
  ciphertext.maxLength = CIPHERTEXT_LIMITS[cipher.name] || 50000;

  cipherDefinitions.forEach((definition) => {
    document.getElementById(definition.controlsId).hidden = definition.name !== cipher.name;
  });

  const activeIndex = availableCiphers.indexOf(cipher);
  const activeCellIndex = getSelectedCellIndex();
  Array.from(carousel.children).forEach((cell, index) => {
    const selected = index === activeCellIndex;
    cell.tabIndex = selected ? 0 : -1;
    cell.setAttribute('aria-hidden', String(!selected));
    if (selected) cell.setAttribute('aria-current', 'true');
    else cell.removeAttribute('aria-current');
  });

  document.querySelector('#roller-position').textContent =
    `${String(activeIndex + 1).padStart(2, '0')} / ${String(availableCiphers.length).padStart(2, '0')} · ${cipher.label}`;
  rotateCarousel();
  if (moveCellFocus) carousel.children[activeCellIndex].focus({ preventScroll: true });
  updateLiveResult();
}

function turnRoller(direction) {
  if (availableCiphers.length < 2) return;
  selectedIndex += direction;
  updateSelectedCipher();
}

function buildCarousel() {
  carousel.replaceChildren();
  // Repeat the available names to make a rounded ring without adding new algorithms.
  const repeats = Math.max(1, Math.round(TARGET_CAROUSEL_FACES / availableCiphers.length));
  const cellCount = repeats * availableCiphers.length;
  for (let index = 0; index < cellCount; index++) {
    const cipherIndex = index % availableCiphers.length;
    const cipher = availableCiphers[cipherIndex];
    const cell = document.createElement('button');
    cell.className = 'carousel__cell';
    cell.type = 'button';
    cell.setAttribute('aria-label', `${cipher.label}, selected cipher. Go to message.`);

    const number = document.createElement('span');
    number.className = 'cell-number';
    number.textContent = `CIPHER ${String(cipherIndex + 1).padStart(2, '0')}`;

    const name = document.createElement('span');
    name.className = 'cell-name';
    name.textContent = cipher.label;

    cell.append(number, name);
    cell.addEventListener('click', () => selectCarouselCell(index));
    carousel.append(cell);
  }

  positionCarouselCells();
  updateSelectedCipher();
  previousButton.disabled = availableCiphers.length < 2;
  nextButton.disabled = availableCiphers.length < 2;
}

async function loadCatalogue() {
  retryButton.hidden = true;
  document.querySelector('#roller-position').textContent = 'Loading ciphers…';

  try {
    const response = await fetch('/api/ciphers');
    if (!response.ok) throw new Error('Unable to load the cipher catalogue. Please try again.');

    const data = await response.json();
    if (!Array.isArray(data.ciphers)) throw new Error('The cipher catalogue could not be read.');

    availableCiphers = cipherDefinitions.flatMap((definition) => {
      const record = data.ciphers.find(
        (cipher) => cipher.display_name === definition.name && cipher.is_available,
      );
      return record
        ? [{ ...definition, algorithmId: record.algorithm_id, requiresKey: record.requires_key }]
        : [];
    });

    if (availableCiphers.length === 0) {
      throw new Error('No ciphers are available yet. Please try again later.');
    }

    selectedIndex = Math.max(
      0,
      availableCiphers.findIndex((cipher) => cipher.name === 'Caesar'),
    );
    buildCarousel();
    operationButtons.forEach((button) => {
      button.disabled = false;
    });
    renderSearchResults();
  } catch (error) {
    document.querySelector('#roller-position').textContent =
      error.message === 'Failed to fetch'
        ? 'Unable to reach the server. Please try again.'
        : error.message;
    retryButton.hidden = false;
  }
}

function renderSearchResults() {
  const query = searchInput.value
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
  searchResults.replaceChildren();
  searchResults.hidden = !query;
  if (!query) return;

  const matches = availableCiphers.filter((cipher) => cipher.name.toLowerCase().includes(query));
  matches.forEach((cipher) => {
    const item = document.createElement('li');
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = cipher.label;
    button.addEventListener('click', () => {
      // Select the shortest turn, including across the last/first face.
      const current = availableCiphers.indexOf(getSelectedCipher());
      const target = availableCiphers.indexOf(cipher);
      let distance = target - current;
      if (distance > availableCiphers.length / 2) distance -= availableCiphers.length;
      if (distance < -availableCiphers.length / 2) distance += availableCiphers.length;
      selectedIndex += distance;
      updateSelectedCipher();
      searchInput.value = '';
      searchResults.hidden = true;
      carousel.children[getSelectedCellIndex()].focus({ preventScroll: true });
    });
    item.append(button);
    searchResults.append(item);
  });

  if (matches.length === 0) {
    const item = document.createElement('li');
    item.className = 'search-empty';
    item.textContent = 'No matching ciphers';
    searchResults.append(item);
  }
}

function updateShiftPreview() {
  const shift = shiftInput.valueAsNumber;
  const preview = document.querySelector('#shift-preview');
  if (!Number.isSafeInteger(shift)) {
    preview.textContent = 'Enter a whole number';
    return;
  }
  const alphabet = 'abcdefghijklmnopqrstuvwxyz';
  preview.textContent = `a → ${alphabet[((shift % 26) + 26) % 26]}`;
}

function changeShift(amount) {
  const shift = shiftInput.valueAsNumber;
  if (!Number.isSafeInteger(shift) || !Number.isSafeInteger(shift + amount)) {
    setFieldError(shiftInput, 'Shift must be a safe whole number.');
    return;
  }
  shiftInput.value = String(shift + amount);
  updateShiftPreview();
  updateLiveResult();
}

function setFieldError(input, message) {
  input.setCustomValidity(message);
  input.setAttribute('aria-invalid', 'true');
  input.title = message;
  return null;
}

function clearKeyErrors() {
  [
    shiftInput,
    keywordInput,
    playfairKeywordInput,
    autokeyKeywordInput,
    columnarKeywordInput,
    affineAInput,
    affineBInput,
    railFenceRailsInput,
    hillKeyInput,
  ].forEach((input) => {
    input.setCustomValidity('');
    input.removeAttribute('aria-invalid');
    input.removeAttribute('title');
  });
}

function parseHillKeyInput() {
  const key = hillKeyInput.value.trim();
  const compactKey = key.replace(/\s/g, '');
  let values;
  if (/^[a-z]+$/i.test(compactKey)) {
    values = Array.from(compactKey.toUpperCase(), (letter) => letter.charCodeAt(0) - 65);
  } else if (/^\d+(?:[\s,;]+\d+)*$/.test(key)) {
    values = key.split(/[\s,;]+/).map(Number);
  } else {
    return { matrix: null, error: 'Use letters A-Z or separated whole numbers.' };
  }

  if (values.length !== 4 && values.length !== 9) {
    return { matrix: null, error: 'Enter exactly 4 or 9 values.' };
  }
  if (values.some((value) => !Number.isInteger(value) || value < 0 || value > 25)) {
    return { matrix: null, error: 'Numbers must be integers between 0 and 25.' };
  }

  const size = Math.sqrt(values.length);
  const matrix = Array.from({ length: size }, (_, row) =>
    values.slice(row * size, (row + 1) * size),
  );
  let det;
  if (size === 2) {
    det = matrix[0][0] * matrix[1][1] - matrix[0][1] * matrix[1][0];
  } else {
    const [[a, b, c], [d, e, f], [g, h, i]] = matrix;
    det = a * (e * i - f * h) - b * (d * i - f * g) + c * (d * h - e * g);
  }
  const error = det % 2 === 0 || det % 13 === 0 ? 'Key matrix must be invertible modulo 26.' : '';
  return { matrix, error };
}

function renderHillMatrix(matrix) {
  const size = matrix?.length || 3;
  hillMatrix.dataset.size = matrix ? String(size) : '';
  hillMatrixBody.replaceChildren();
  for (let row = 0; row < size; row++) {
    const tableRow = document.createElement('tr');
    for (let column = 0; column < size; column++) {
      const cell = document.createElement('td');
      cell.textContent = matrix ? String(matrix[row][column]) : '-';
      tableRow.append(cell);
    }
    hillMatrixBody.append(tableRow);
  }
}

// Return only the selected cipher's key never coerce an empty number field to zero.
function readKey(cipher) {
  if (cipher.name === 'Baconian') {
    // These settings select the public code table and notation, rather than a secret key.
    return { variant: Number(baconianVariantInput.value), format: baconianFormatInput.value };
  }

  if (!cipher.requiresKey) return {};

  if (cipher.name === 'Hill') {
    const { matrix, error } = parseHillKeyInput();
    renderHillMatrix(matrix);
    hillKeyHelp.textContent = error || HILL_KEY_HELP;
    if (error) return setFieldError(hillKeyInput, error);
    return { keyword: hillKeyInput.value };
  }

  if (cipher.name === 'Rail Fence') {
    const rails = railFenceRailsInput.valueAsNumber;
    if (!Number.isSafeInteger(rails) || rails < 2) {
      return setFieldError(railFenceRailsInput, 'Rails must be a safe whole number of at least 2.');
    }
    return { rails };
  }

  if (cipher.name === 'Caesar') {
    if (!Number.isSafeInteger(shiftInput.valueAsNumber)) {
      return setFieldError(
        shiftInput,
        'Shift must be a safe whole number. Negative shifts are allowed.',
      );
    }
    return { shift: shiftInput.valueAsNumber };
  }

  const keywordFields = {
    Vigenere: keywordInput,
    Playfair: playfairKeywordInput,
    Autokey: autokeyKeywordInput,
    'Columnar Transposition': columnarKeywordInput,
  };
  if (keywordFields[cipher.name]) {
    const input = keywordFields[cipher.name];
    if (!/^[a-z]+$/i.test(input.value)) {
      return setFieldError(input, 'Keyword must contain one or more letters only (A–Z).');
    }
    if (input === columnarKeywordInput && input.value.length > 128) {
      return setFieldError(input, 'Columnar keyword must contain at most 128 letters.');
    }
    return { keyword: input.value };
  }

  const a = affineAInput.valueAsNumber;
  const b = affineBInput.valueAsNumber;
  if (!Number.isInteger(a) || a < 0 || a > 25) {
    return setFieldError(affineAInput, 'a must be a whole number between 0 and 25.');
  }
  if (a % 2 === 0 || a === 13) {
    return setFieldError(affineAInput, 'a must be odd and must not be 13 (coprime with 26).');
  }
  if (!Number.isInteger(b) || b < 0 || b > 25) {
    return setFieldError(affineBInput, 'b must be a whole number between 0 and 25.');
  }
  return { a, b };
}

function updateLiveResult(delay = 0) {
  cancelOperation();
  clearKeyErrors();
  const cipher = getSelectedCipher();
  if (!cipher) return;

  // Validate keys and update the Hill preview even before a message has been entered.
  const key = readKey(cipher);
  const { source, output } = getMessageFields();
  if (source.value.length === 0) {
    output.value = '';
    output.placeholder = getOutputPlaceholder();
    return;
  }

  // Keep the last result while typing and waiting; show no placeholder between results.
  output.placeholder = '';

  if (key == null) {
    output.value = '';
    return;
  }

  const data = {
    algorithmId: cipher.algorithmId,
    text: source.value,
    key,
    operation: operationMode,
  };

  if (delay > 0) {
    // Restarted on every edit: one request after the user pauses typing.
    operationTimer = window.setTimeout(() => runCipherRequest(data, output), delay);
    return;
  }

  runCipherRequest(data, output);
}

async function runCipherRequest(data, output) {
  operationTimer = null;
  const request = new AbortController();
  pendingOperation = request;
  setOperationBusy(true);

  try {
    const response = await fetch(`/api/ciphers/${data.operation}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ algorithmId: data.algorithmId, text: data.text, key: data.key }),
      signal: request.signal,
    });
    const results = await response.json();
    if (!response.ok) throw new Error(results.message || 'The message could not be transformed.');
    if (pendingOperation !== request) return;

    output.value = results.text;
  } catch (error) {
    if (error.name === 'AbortError' || pendingOperation !== request) return;
    output.value = '';
    output.placeholder =
      error.message === 'Failed to fetch'
        ? 'Unable to reach the server. Keep typing to retry.'
        : error.message;
  } finally {
    if (pendingOperation === request) {
      pendingOperation = null;
      setOperationBusy(false);
    }
  }
}

function setTheme(theme) {
  document.documentElement.dataset.theme = theme;
  themeButton.setAttribute('aria-label', `Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`);
}

document.addEventListener('pointerdown', () => {
  document.documentElement.dataset.focusMethod = 'pointer';
});
document.addEventListener('keydown', (event) => {
  if (event.key === 'Tab') document.documentElement.dataset.focusMethod = 'keyboard';
});

previousButton.addEventListener('click', () => turnRoller(-1));
nextButton.addEventListener('click', () => turnRoller(1));
roller.addEventListener('keydown', (event) => {
  if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
    event.preventDefault();
    turnRoller(event.key === 'ArrowUp' ? -1 : 1);
  }
});
searchInput.addEventListener('input', renderSearchResults);
searchInput.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') searchResults.hidden = true;
  if (event.key === 'ArrowDown' && !searchResults.hidden) {
    event.preventDefault();
    searchResults.querySelector('button')?.focus();
  }
});
document.addEventListener('click', (event) => {
  if (!event.target.closest('.search-results, .search-box')) searchResults.hidden = true;
});
searchResults.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') {
    searchResults.hidden = true;
    searchInput.focus();
  }
});

document.querySelector('#decrease-shift').addEventListener('click', () => changeShift(-1));
document.querySelector('#increase-shift').addEventListener('click', () => changeShift(1));
shiftInput.addEventListener('input', updateShiftPreview);
[plaintext, ciphertext].forEach((input) => {
  input.addEventListener('input', (event) => {
    if (!input.readOnly && !event.isComposing) updateLiveResult(TYPING_DELAY);
  });
  input.addEventListener('compositionend', () => {
    if (!input.readOnly) updateLiveResult(TYPING_DELAY);
  });
});
[
  shiftInput,
  keywordInput,
  playfairKeywordInput,
  autokeyKeywordInput,
  columnarKeywordInput,
  affineAInput,
  affineBInput,
  railFenceRailsInput,
  hillKeyInput,
].forEach((input) => {
  input.addEventListener('input', () => updateLiveResult(TYPING_DELAY));
});
[baconianVariantInput, baconianFormatInput].forEach((input) => {
  input.addEventListener('change', () => updateLiveResult());
});
operationButtons.forEach((button) =>
  button.addEventListener('click', () => setOperationMode(button.dataset.operation)),
);
retryButton.addEventListener('click', loadCatalogue);
themeButton.addEventListener('click', () =>
  setTheme(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'),
);

setTheme('light');

// Recalculate the radius when the mobile layout changes the cell height.
new ResizeObserver(positionCarouselCells).observe(scene);
new ResizeObserver(fitCipherWatermark).observe(cipherWatermark);
animateCipherLabels('Caesar');
updateShiftPreview();
loadCatalogue();
