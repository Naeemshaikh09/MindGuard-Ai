const express = require('express');
const router = express.Router();
const { doctorLogin, doctorRegisterAuth, setupPassword } = require('../controllers/doctorAuthController');

router.post('/login', doctorLogin);
router.post('/register-auth', doctorRegisterAuth);
router.post('/setup-password', setupPassword);

module.exports = router;
