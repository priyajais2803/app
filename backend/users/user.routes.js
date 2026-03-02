const express = require('express');
const router = express.Router();
const { authenticate } = require('../middleware/authenticate');
const authorize = require('../middleware/authorize');
const {
    getProfile,
    updateProfile,
    updateProfileValidation,
    listUsers,
    getUserById,
    deleteUser,
} = require('./user.controller');

// Authenticated user — own profile
router.get('/profile', authenticate, getProfile);
router.put('/profile', authenticate, updateProfileValidation, updateProfile);

// Admin — user management
router.get('/', authenticate, authorize('admin'), listUsers);
router.get('/:id', authenticate, authorize('admin'), getUserById);
router.delete('/:id', authenticate, authorize('admin'), deleteUser);

module.exports = router;
