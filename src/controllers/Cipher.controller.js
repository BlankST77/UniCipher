const model = require('../models/Cipher.model');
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
// encrypt
module.exports.encrypt = (req, res) => {
  res.status(501).json({ message: 'Encryption is not implemented yet.' });
};

// decrypt
module.exports.decrypt = (req, res) => {
  res.status(501).json({ message: 'Decryption is not implemented yet.' });
};
