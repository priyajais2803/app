const express = require('express');
const router = express.Router();
const { authenticate } = require('../middleware/authenticate');
const authorize = require('../middleware/authorize');
const {
    getProfile,
    updateProfile,
    updateProfileValidation,
    listUsers,
} = require('./user.controller');

router.get('/profile', authenticate, getProfile);
router.put('/profile', authenticate, updateProfileValidation, updateProfile);
router.get('/', authenticate, authorize('admin'), listUsers);

module.exports = router;
