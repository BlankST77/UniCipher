const model = require('../models/User.model');
const jwt = require('jsonwebtoken');
const { cleanText, isUuid } = require('../utils/validation');

// users POST
// validateAuthConfiguration
module.exports.validateAuthConfiguration = (req, res, next) => {
  const { JWT_SECRET_KEY, JWT_EXPIRES_IN, JWT_ALGORITHM } = process.env;

  if (
    !JWT_SECRET_KEY?.trim() ||
    !JWT_EXPIRES_IN?.trim() ||
    !['HS256', 'HS384', 'HS512'].includes(JWT_ALGORITHM)
  ) {
    res.status(500).json({ message: 'Authentication configuration error.' });
    return;
  }

  const data = {
    algorithm: JWT_ALGORITHM,
    expiresIn: JWT_EXPIRES_IN,
  };

  try {
    jwt.sign({}, JWT_SECRET_KEY, data);
    next();
  } catch (error) {
    console.error('Error validateAuthConfiguration:', error);
    next(error);
  }
};

// validateRegistration
module.exports.validateRegistration = (req, res, next) => {
  if (req.body == undefined) {
    res.status(400).json({ message: 'JSON body is not defined' });
    return;
  }

  if (typeof req.body !== 'object' || Array.isArray(req.body)) {
    res.status(400).json({ message: 'JSON body must be an object.' });
    return;
  }

  const username = cleanText(req.body.username).toLowerCase();
  const { password } = req.body;

  if (!/^[a-z0-9_]{3,50}$/.test(username)) {
    res
      .status(400)
      .json({ message: 'Username must contain 3 to 50 letters, numbers, or underscores.' });
    return;
  }

  if (
    typeof password !== 'string' ||
    Array.from(password).length < 12 ||
    !/[0-9]/.test(password) ||
    !/[A-Z]/.test(password) ||
    !/[a-z]/.test(password) ||
    !/[\p{P}\p{S}]/u.test(password)
  ) {
    res.status(400).json({
      message:
        'Password must contain at least 12 characters, including a number, an uppercase letter, a lowercase letter, and a special character.',
    });
    return;
  }

  if (Buffer.byteLength(password, 'utf8') > 72) {
    res.status(400).json({ message: 'Password must contain at most 72 UTF-8 bytes.' });
    return;
  }

  const data = {
    username,
  };

  res.locals.data = data;
  next();
};

// checkUsernameExists
module.exports.checkUsernameExists = async (req, res, next) => {
  const data = {
    username: res.locals.data.username,
  };

  try {
    const results = await model.selectByUsername(data);

    if (results != null) {
      res.status(409).json({ message: 'Username already exists.' });
      return;
    }

    next();
  } catch (error) {
    console.error('Error checkUsernameExists:', error);
    next(error);
  }
};

// register
module.exports.register = async (req, res, next) => {
  const data = {
    username: res.locals.data.username,
    passwordHash: res.locals.hash,
  };

  try {
    const results = await model.create(data);

    res.locals.user = results;
    res.locals.userId = results.user_id;
    res.locals.message = 'Registration successful.';
    next();
  } catch (error) {
    console.error('Error register:', error);
    next(error);
  }
};

// login
module.exports.login = async (req, res, next) => {
  if (req.body == undefined) {
    res.status(400).json({ message: 'JSON body is not defined' });
    return;
  }

  if (typeof req.body !== 'object' || Array.isArray(req.body)) {
    res.status(400).json({ message: 'JSON body must be an object.' });
    return;
  }

  const username = cleanText(req.body.username).toLowerCase();
  const { password } = req.body;

  if (
    !username ||
    typeof password !== 'string' ||
    !password.length ||
    Buffer.byteLength(password, 'utf8') > 72
  ) {
    res.status(400).json({ message: 'A username and password are required.' });
    return;
  }

  const data = {
    username,
  };

  try {
    const results = await model.selectByUsername(data);

    if (results == null) {
      res.status(401).json({ message: 'Invalid username or password.' });
      return;
    }

    const { password_hash: passwordHash, ...user } = results;
    res.locals.hash = passwordHash;
    res.locals.user = user;
    res.locals.userId = results.user_id;
    res.locals.message = 'Login successful.';
    next();
  } catch (error) {
    console.error('Error login:', error);
    next(error);
  }
};

// users protected routes
// loadAuthenticatedUser
module.exports.loadAuthenticatedUser = async (req, res, next) => {
  if (!isUuid(res.locals.userId)) {
    res.status(401).json({ message: 'Invalid token.' });
    return;
  }

  const data = {
    userId: res.locals.userId,
  };

  try {
    const results = await model.selectByUserId(data);

    if (results == null) {
      res.status(401).json({ message: 'Invalid token.' });
      return;
    }

    res.locals.user = results;
    next();
  } catch (error) {
    console.error('Error loadAuthenticatedUser:', error);
    next(error);
  }
};

// users GET
// getMe
module.exports.getMe = (req, res) => {
  res.status(200).json({ user: res.locals.user });
};

// users POST
// logout
module.exports.logout = (req, res) => {
  // The client must discard the stateless Bearer JWT on logout.
  res.status(204).end();
};
