const express = require('express');
const router = express.Router();
const { authenticate } = require('../middleware/authenticate');
const authorize = require('../middleware/authorize');
const {
    upload,
    createLesson,
    listLessons,
    getLesson,
    updateLesson,
    deleteLesson,
    lessonValidation,
} = require('./lesson.controller');

// Lesson routes
router.get('/courses/:courseId/lessons', authenticate, listLessons);
router.get('/lessons/:id', authenticate, getLesson);
router.post(
    '/courses/:courseId/lessons',
    authenticate,
    authorize('admin'),
    upload.single('file'),
    lessonValidation,
    createLesson
);
router.put(
    '/lessons/:id',
    authenticate,
    authorize('admin'),
    upload.single('file'),
    lessonValidation,
    updateLesson
);
router.delete('/lessons/:id', authenticate, authorize('admin'), deleteLesson);

module.exports = router;
