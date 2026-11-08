const express = require('express');
const savedKeysController = require('../controllers/SavedKeys.controller');
const jwtMiddleware = require('../middlewares/jwt.middleware');
const userController = require('../controllers/User.controller');

const router = express.Router();
router.use(jwtMiddleware.verifyToken, userController.loadAuthenticatedUser);

router.get('/', savedKeysController.getSavedKeys);
router.post('/', savedKeysController.createSavedKey);
router.param('keyId', savedKeysController.validateKeyId);
router.get('/:keyId', savedKeysController.getSavedKeyById);
router.patch('/:keyId/favourite', savedKeysController.updateFavourite);
router.delete('/:keyId', savedKeysController.deleteSavedKey);

module.exports = router;
