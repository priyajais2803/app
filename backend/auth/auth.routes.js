const express = require('express');
const router = express.Router();
const { authLimiter } = require('../middleware/rateLimiter');
const {
    register,
    login,
    registerValidation,
    loginValidation,
} = require('./auth.controller');

router.post('/register', authLimiter, registerValidation, register);
router.post('/login', authLimiter, loginValidation, login);

module.exports = router;
