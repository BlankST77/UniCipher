const express = require('express');
const userController = require('../controllers/User.controller');
const bcryptMiddleware = require('../middlewares/bcrypt.middleware');
const jwtMiddleware = require('../middlewares/jwt.middleware');

const router = express.Router();

// Registration and login accept username and password only.
router.post(
  '/register',
  userController.validateRegistration,
  userController.validateAuthConfiguration,
  userController.checkUsernameExists,
  bcryptMiddleware.hashPassword,
  userController.register,
  jwtMiddleware.generateToken,
  jwtMiddleware.sendToken,
);

router.post(
  '/login',
  userController.validateAuthConfiguration,
  userController.login,
  bcryptMiddleware.comparePassword,
  jwtMiddleware.generateToken,
  jwtMiddleware.sendToken,
);

router.get(
  '/me',
  jwtMiddleware.verifyToken,
  userController.loadAuthenticatedUser,
  userController.getMe,
);

router.post(
  '/logout',
  jwtMiddleware.verifyToken,
  userController.loadAuthenticatedUser,
  userController.logout,
);

module.exports = router;
