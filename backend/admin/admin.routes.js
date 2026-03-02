const express = require('express');
const router = express.Router();
const { authenticate } = require('../middleware/authenticate');
const authorize = require('../middleware/authorize');
const {
    getStats,
    listAllEnrollments,
    getUserDetail,
} = require('./admin.controller');

// All admin routes require authentication + admin role
router.use(authenticate, authorize('admin'));

router.get('/stats', getStats);
router.get('/enrollments', listAllEnrollments);
router.get('/users/:id', getUserDetail);

module.exports = router;
