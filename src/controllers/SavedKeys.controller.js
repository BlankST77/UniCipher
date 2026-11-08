const model = require('../models/SavedKeys.model');
const cipherModel = require('../models/Cipher.model');
const { cleanText, isAlgorithmId, isUuid } = require('../utils/validation');

// savedkeys route parameters
// validateKeyId
module.exports.validateKeyId = (req, res, next) => {
  if (!isUuid(req.params.keyId)) {
    res.status(400).json({ message: 'Invalid saved key ID.' });
    return;
  }

  next();
};

// savedkeys GET
// getSavedKeys
module.exports.getSavedKeys = async (req, res, next) => {
  if (req.query.favourites !== undefined && !['true', 'false'].includes(req.query.favourites)) {
    res.status(400).json({ message: 'favourites must be true or false.' });
    return;
  }

  const data = {
    userId: res.locals.userId,
    favouritesOnly: req.query.favourites === 'true',
  };

  try {
    const results = await model.selectByUserId(data);

    res.status(200).json({ savedKeys: results });
  } catch (error) {
    console.error('Error getSavedKeys:', error);
    next(error);
  }
};

// getSavedKeyById
module.exports.getSavedKeyById = async (req, res, next) => {
  const data = {
    keyId: req.params.keyId,
    userId: res.locals.userId,
  };

  try {
    const results = await model.selectById(data);

    if (results == null) {
      res.status(404).json({ message: 'Saved key not found.' });
      return;
    }

    res.status(200).json({ savedKey: results });
  } catch (error) {
    console.error('Error getSavedKeyById:', error);
    next(error);
  }
};

// savedkeys POST
// createSavedKey
module.exports.createSavedKey = async (req, res, next) => {
  if (req.body == undefined) {
    res.status(400).json({ message: 'JSON body is not defined' });
    return;
  }

  if (typeof req.body !== 'object' || Array.isArray(req.body)) {
    res.status(400).json({ message: 'JSON body must be an object.' });
    return;
  }

  const keyName = cleanText(req.body.keyName);
  const { algorithmId, plaintext, ciphertext, keyValue = null } = req.body;

  if (!isAlgorithmId(algorithmId) || !keyName || keyName.length > 100) {
    res
      .status(400)
      .json({ message: 'A valid algorithmId and keyName (1 to 100 characters) are required.' });
    return;
  }

  if (
    typeof plaintext !== 'string' ||
    !plaintext.length ||
    typeof ciphertext !== 'string' ||
    !ciphertext.length
  ) {
    res.status(400).json({ message: 'plaintext and ciphertext must be nonempty strings.' });
    return;
  }

  if (keyValue !== null && typeof keyValue !== 'string') {
    res.status(400).json({ message: 'keyValue must be a string or null.' });
    return;
  }

  const data = {
    userId: res.locals.userId,
    algorithmId: Number(algorithmId),
    keyName,
    plaintext,
    ciphertext,
    keyValue,
  };

  const cipherData = {
    algorithmId: data.algorithmId,
  };

  try {
    const cipherResults = await cipherModel.selectById(cipherData);

    if (cipherResults == null) {
      res.status(404).json({ message: 'Cipher not found.' });
      return;
    }

    const results = await model.create(data);

    res.status(201).json({ savedKey: results });
  } catch (error) {
    console.error('Error createSavedKey:', error);
    next(error);
  }
};

// savedkeys PATCH
// updateFavourite
module.exports.updateFavourite = async (req, res, next) => {
  if (req.body == undefined) {
    res.status(400).json({ message: 'JSON body is not defined' });
    return;
  }

  if (typeof req.body !== 'object' || Array.isArray(req.body)) {
    res.status(400).json({ message: 'JSON body must be an object.' });
    return;
  }

  if (typeof req.body.isFavourite !== 'boolean') {
    res.status(400).json({ message: 'isFavourite must be a boolean.' });
    return;
  }

  const data = {
    keyId: req.params.keyId,
    userId: res.locals.userId,
    isFavourite: req.body.isFavourite,
  };

  try {
    const results = await model.updateFavourite(data);

    if (results == null) {
      res.status(404).json({ message: 'Saved key not found.' });
      return;
    }

    res.status(200).json({ savedKey: results });
  } catch (error) {
    console.error('Error updateFavourite:', error);
    next(error);
  }
};

// savedkeys DELETE
// deleteSavedKey
module.exports.deleteSavedKey = async (req, res, next) => {
  const data = {
    keyId: req.params.keyId,
    userId: res.locals.userId,
  };

  try {
    const results = await model.deleteById(data);

    if (!results) {
      res.status(404).json({ message: 'Saved key not found.' });
      return;
    }

    res.status(204).end();
  } catch (error) {
    console.error('Error deleteSavedKey:', error);
    next(error);
  }
};
