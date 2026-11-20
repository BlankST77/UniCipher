const { caesarEncrypt, caesarDecrypt } = require('./caesar');
const { vigEncrypt, vigDecrypt } = require('./vignere');
const { affineEncrypt, affineDecrypt } = require('./affine');
const { atbashEncrypt, atbashDecrypt } = require('./atbash');
const { playfairEncrypt, playfairDecrypt } = require('./playfair');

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
};
