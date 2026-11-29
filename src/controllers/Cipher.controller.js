const model = require('../models/Cipher.model');
const cipherServices = require('../services/ciphers');
const { isAlgorithmId } = require('../utils/validation');

// ciphers GET
// getAllCiphers
module.exports.getAllCiphers = async (req, res, next) => {
  try {
    const results = await model.selectAll();

    res.status(200).json({ ciphers: results });
  } catch (error) {
    console.error('Error getAllCiphers:', error);
    next(error);
  }
};

// getCipherById
module.exports.getCipherById = async (req, res, next) => {
  if (!isAlgorithmId(req.params.algorithmId)) {
    res.status(400).json({ message: 'Invalid algorithm ID.' });
    return;
  }

  const data = {
    algorithmId: Number(req.params.algorithmId),
  };

  try {
    const results = await model.selectById(data);

    if (results == null) {
      res.status(404).json({ message: 'Cipher not found.' });
      return;
    }

    res.status(200).json({ cipher: results });
  } catch (error) {
    console.error('Error getCipherById:', error);
    next(error);
  }
};

// ciphers POST
// validateCipherRequest
module.exports.validateCipherRequest = (req, res, next) => {
  if (req.body == null || typeof req.body !== 'object' || Array.isArray(req.body)) {
    res.status(400).json({ message: 'A JSON body is required.' });
    return;
  }

  if (!isAlgorithmId(req.body.algorithmId)) {
    res.status(400).json({ message: 'A valid algorithmId is required.' });
    return;
  }

  if (typeof req.body.text !== 'string' || req.body.text.length === 0) {
    res.status(400).json({ message: 'Enter a message to encrypt or decrypt.' });
    return;
  }

  // Encoded Baconian output can use six characters per plaintext letter, including spacing.
  if (req.body.text.length > 300000) {
    res.status(400).json({ message: 'Messages must contain at most 300,000 characters.' });
    return;
  }

  if (req.body.key != null && (typeof req.body.key !== 'object' || Array.isArray(req.body.key))) {
    res.status(400).json({ message: 'Key must be an object.' });
    return;
  }

  const data = {
    algorithmId: Number(req.body.algorithmId),
    text: req.body.text,
    key:
      req.body.key == null
        ? null
        : {
            shift: req.body.key.shift,
            keyword: req.body.key.keyword,
            a: req.body.key.a,
            b: req.body.key.b,
            variant: req.body.key.variant,
            format: req.body.key.format,
            rails: req.body.key.rails,
          },
  };

  res.locals.data = data;
  next();
};

// loadCipherForOperation
module.exports.loadCipherForOperation = async (req, res, next) => {
  const data = { algorithmId: res.locals.data.algorithmId };

  try {
    const results = await model.selectById(data);

    if (results == null) {
      res.status(404).json({ message: 'Cipher not found.' });
      return;
    }

    if (!results.is_available || !Object.hasOwn(cipherServices, results.display_name)) {
      res.status(501).json({ message: 'This cipher is not available yet.' });
      return;
    }

    if (results.requires_key && res.locals.data.key == null) {
      res.status(400).json({ message: 'A key object is required for this cipher.' });
      return;
    }

    res.locals.cipher = results;
    next();
  } catch (error) {
    console.error('Error loadCipherForOperation:', error);
    next(error);
  }
};

async function runCipherOperation(req, res, next, operation) {
  const data = res.locals.data;
  const cipher = res.locals.cipher;

  let maxLength = 50000;
  if (operation === 'decrypt') {
    if (cipher.display_name === 'Baconian') maxLength = 300000;
    else if (cipher.display_name === 'Hill') maxLength = 50001;
    else if (cipher.display_name === 'Columnar Transposition') maxLength = 50127;
  }
  if (data.text.length > maxLength) {
    res.status(400).json({
      message: `Messages must contain at most ${maxLength.toLocaleString('en-US')} characters.`,
    });
    return;
  }

  // The existing Vigenere service throws a generic Error for an invalid keyword.
  if (
    cipher.display_name === 'Vigenere' &&
    (typeof data.key.keyword !== 'string' || !/^[a-z]+$/i.test(data.key.keyword))
  ) {
    res.status(400).json({ message: 'Keyword must contain one or more letters only (A–Z).' });
    return;
  }

  try {
    const results = await cipherServices[cipher.display_name][operation](data.text, data.key);

    res.status(200).json({ algorithmId: data.algorithmId, operation, text: results });
  } catch (error) {
    if (error instanceof TypeError || error instanceof RangeError) {
      res.status(400).json({ message: error.message });
      return;
    }

    console.error(`Error ${operation}:`, error);
    next(error);
  }
}

// encrypt
module.exports.encrypt = async (req, res, next) => {
  await runCipherOperation(req, res, next, 'encrypt');
};

// decrypt
module.exports.decrypt = async (req, res, next) => {
  await runCipherOperation(req, res, next, 'decrypt');
};
