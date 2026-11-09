const express = require('express');
const cipherController = require('../controllers/Cipher.controller');

const router = express.Router();

router.get('/', cipherController.getAllCiphers);
router.post(
  '/encrypt',
  cipherController.validateCipherRequest,
  cipherController.loadCipherForOperation,
  cipherController.encrypt,
);
router.post(
  '/decrypt',
  cipherController.validateCipherRequest,
  cipherController.loadCipherForOperation,
  cipherController.decrypt,
);
router.get('/:algorithmId', cipherController.getCipherById);

module.exports = router;
