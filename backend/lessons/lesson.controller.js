const { body, validationResult } = require('express-validator');
const multer = require('multer');
const { Lesson, Course, Enrollment } = require('../models');
const storageService = require('../storage/storage.service');

// ─── Multer — memory storage for S3 upload ──────────────────────────────────
const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 100 * 1024 * 1024 }, // 100 MB
    fileFilter: (req, file, cb) => {
        const allowedTypes = [
            'video/mp4', 'video/webm', 'video/avi', 'video/quicktime',
            'application/pdf',
        ];
        if (allowedTypes.includes(file.mimetype)) {
            cb(null, true);
        } else {
            cb(new Error('Invalid file type. Only videos (mp4, webm, avi, mov) and PDFs are allowed.'));
        }
    },
});

// ─── Validation ──────────────────────────────────────────────────────────────
// Create: title is required
const createLessonValidation = [
    body('title').trim().notEmpty().withMessage('Title is required'),
    body('sort_order').optional().isInt({ min: 0 }).withMessage('Sort order must be a non-negative integer'),
];

// Update: title is optional (PATCH-style)
const updateLessonValidation = [
    body('title').optional().trim().notEmpty().withMessage('Title cannot be empty'),
    body('sort_order').optional().isInt({ min: 0 }).withMessage('Sort order must be a non-negative integer'),
];

// ─── POST /api/courses/:courseId/lessons  (admin only) ──────────────────────
const createLesson = async (req, res, next) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ error: 'Validation failed', details: errors.array() });
        }

        const { courseId } = req.params;
        const course = await Course.findByPk(courseId);
        if (!course) {
            return res.status(404).json({ error: 'Course not found.' });
        }

        if (!req.file) {
            return res.status(400).json({ error: 'A file (video or PDF) is required.' });
        }

        // Upload to S3-compatible storage
        const { key } = await storageService.uploadFile(req.file);

        const type = req.file.mimetype === 'application/pdf' ? 'pdf' : 'video';

        const lesson = await Lesson.create({
            course_id: courseId,
            title: req.body.title,
            type,
            file_url: key, // store the S3 key, signed URL generated on read
            sort_order: req.body.sort_order || 0,
        });

        res.status(201).json({ message: 'Lesson created successfully.', lesson });
    } catch (error) {
        next(error);
    }
};

// ─── GET /api/courses/:courseId/lessons ─────────────────────────────────────
const listLessons = async (req, res, next) => {
    try {
        const { courseId } = req.params;

        const course = await Course.findByPk(courseId);
        if (!course) {
            return res.status(404).json({ error: 'Course not found.' });
        }

        // Admin can always view; students must be enrolled
        if (req.user.role !== 'admin') {
            const enrollment = await Enrollment.findOne({
                where: { user_id: req.user.id, course_id: courseId },
            });
            if (!enrollment) {
                return res.status(403).json({
                    error: 'You must be enrolled in this course to view its lessons.',
                });
            }
        }

        const lessons = await Lesson.findAll({
            where: { course_id: courseId },
            attributes: ['id', 'title', 'type', 'sort_order', 'created_at'],
            order: [['sort_order', 'ASC'], ['created_at', 'ASC']],
        });

        res.json({ lessons });
    } catch (error) {
        next(error);
    }
};

// ─── GET /api/lessons/:id ────────────────────────────────────────────────────
const getLesson = async (req, res, next) => {
    try {
        const lesson = await Lesson.findByPk(req.params.id, {
            include: [{ model: Course, as: 'course', attributes: ['id', 'title'] }],
        });

        if (!lesson) {
            return res.status(404).json({ error: 'Lesson not found.' });
        }

        // Admin can always access; students must be enrolled
        if (req.user.role !== 'admin') {
            const enrollment = await Enrollment.findOne({
                where: { user_id: req.user.id, course_id: lesson.course_id },
            });
            if (!enrollment) {
                return res.status(403).json({
                    error: 'You must be enrolled in this course to access its lessons.',
                });
            }
        }

        // Generate a time-limited signed URL (1 hour)
        const signedUrl = await storageService.generateSignedUrl(lesson.file_url);

        res.json({
            lesson: {
                ...lesson.toJSON(),
                signed_url: signedUrl,
                file_url: undefined, // hide the raw S3 key from the response
            },
        });
    } catch (error) {
        next(error);
    }
};

// ─── PUT /api/lessons/:id  (admin only) ─────────────────────────────────────
const updateLesson = async (req, res, next) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ error: 'Validation failed', details: errors.array() });
        }

        const lesson = await Lesson.findByPk(req.params.id);
        if (!lesson) {
            return res.status(404).json({ error: 'Lesson not found.' });
        }

        const updates = {};
        if (req.body.title !== undefined) updates.title = req.body.title;
        if (req.body.sort_order !== undefined) updates.sort_order = req.body.sort_order;

        // Replace file if a new one is uploaded
        if (req.file) {
            await storageService.deleteFile(lesson.file_url);
            const { key } = await storageService.uploadFile(req.file);
            updates.file_url = key;
            updates.type = req.file.mimetype === 'application/pdf' ? 'pdf' : 'video';
        }

        if (Object.keys(updates).length === 0) {
            return res.status(400).json({ error: 'No fields to update.' });
        }

        await lesson.update(updates);

        res.json({ message: 'Lesson updated successfully.', lesson });
    } catch (error) {
        next(error);
    }
};

// ─── DELETE /api/lessons/:id  (admin only) ──────────────────────────────────
const deleteLesson = async (req, res, next) => {
    try {
        const lesson = await Lesson.findByPk(req.params.id);
        if (!lesson) {
            return res.status(404).json({ error: 'Lesson not found.' });
        }

        // Delete file from S3 first
        await storageService.deleteFile(lesson.file_url);

        await lesson.destroy();
        res.json({ message: 'Lesson deleted successfully.' });
    } catch (error) {
        next(error);
    }
};

module.exports = {
    upload,
    createLesson,
    listLessons,
    getLesson,
    updateLesson,
    deleteLesson,
    createLessonValidation,
    updateLessonValidation,
};
