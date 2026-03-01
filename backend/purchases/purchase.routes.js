const express = require('express');
const router = express.Router();
const { authenticate } = require('../middleware/authenticate');
const { enrollInCourse, listEnrollments } = require('./purchase.controller');

router.post('/courses/:courseId/enroll', authenticate, enrollInCourse);
router.get('/enrollments', authenticate, listEnrollments);

module.exports = router;
