const { caesarEncrypt, caesarDecrypt } = require('./caesar');
const { vigEncrypt, vigDecrypt } = require('./vignere');
const { affineEncrypt, affineDecrypt } = require('./affine');
const { atbashEncrypt, atbashDecrypt } = require('./atbash');
const { playfairEncrypt, playfairDecrypt } = require('./playfair');
const { baconianEncrypt, baconianDecrypt } = require('./baconian');
const { railFenceEncrypt, railFenceDecrypt } = require('./railfence');
const { hillEncrypt, hillDecrypt } = require('./hill');
const { autokeyEncrypt, autokeyDecrypt } = require('./autokey');
const { columnarEncrypt, columnarDecrypt } = require('./columnar');

// Names match the catalogue. Keep algorithm IDs in the database, not in the UI.
module.exports = {
  Atbash: {
    encrypt: (text) => atbashEncrypt(text),
    decrypt: (text) => atbashDecrypt(text),
  },
  Caesar: {
    encrypt: (text, key) => caesarEncrypt(text, key.shift),
    decrypt: (text, key) => caesarDecrypt(text, key.shift),
  },
  Vigenere: {
    encrypt: (text, key) => vigEncrypt(text, key.keyword),
    decrypt: (text, key) => vigDecrypt(text, key.keyword),
  },
  Affine: {
    encrypt: (text, key) => affineEncrypt(text, key.a, key.b),
    decrypt: (text, key) => affineDecrypt(text, key.a, key.b),
  },
  Playfair: {
    encrypt: (text, key) => playfairEncrypt(text, key.keyword),
    decrypt: (text, key) => playfairDecrypt(text, key.keyword),
  },
  Baconian: {
    encrypt: (text, key) => baconianEncrypt(text, key?.variant, key?.format),
    decrypt: (text, key) => baconianDecrypt(text, key?.variant, key?.format),
  },
  'Rail Fence': {
    encrypt: (text, key) => railFenceEncrypt(text, key.rails),
    decrypt: (text, key) => railFenceDecrypt(text, key.rails),
  },
  Hill: {
    encrypt: (text, key) => hillEncrypt(text, key.keyword),
    decrypt: (text, key) => hillDecrypt(text, key.keyword),
  },
  Autokey: {
    encrypt: (text, key) => autokeyEncrypt(text, key.keyword),
    decrypt: (text, key) => autokeyDecrypt(text, key.keyword),
  },
  'Columnar Transposition': {
    encrypt: (text, key) => columnarEncrypt(text, key.keyword),
    decrypt: (text, key) => columnarDecrypt(text, key.keyword),
  },
};
