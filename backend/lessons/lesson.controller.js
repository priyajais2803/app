const { body, validationResult } = require('express-validator');
const multer = require('multer');
const { Lesson, Course, Enrollment } = require('../models');
const storageService = require('../storage/storage.service');

// Multer memory storage for S3 upload
const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 100 * 1024 * 1024 }, // 100MB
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

const lessonValidation = [
    body('title').trim().notEmpty().withMessage('Title is required'),
    body('sort_order').optional().isInt({ min: 0 }).withMessage('Sort order must be a non-negative integer'),
];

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
            return res.status(400).json({ error: 'File is required.' });
        }

        // Upload to S3
        const { key, fileUrl } = await storageService.uploadFile(req.file);

        // Determine type from mimetype
        const type = req.file.mimetype === 'application/pdf' ? 'pdf' : 'video';

        const lesson = await Lesson.create({
            course_id: courseId,
            title: req.body.title,
            type,
            file_url: key, // Store the S3 key, not the full URL
            sort_order: req.body.sort_order || 0,
        });

        res.status(201).json({ message: 'Lesson created', lesson });
    } catch (error) {
        next(error);
    }
};

const listLessons = async (req, res, next) => {
    try {
        const { courseId } = req.params;

        const course = await Course.findByPk(courseId);
        if (!course) {
            return res.status(404).json({ error: 'Course not found.' });
        }

        // Check if user is admin or enrolled
        if (req.user.role !== 'admin') {
            const enrollment = await Enrollment.findOne({
                where: { user_id: req.user.id, course_id: courseId },
            });
            if (!enrollment) {
                return res.status(403).json({ error: 'You must be enrolled in this course to view lessons.' });
            }
        }

        const lessons = await Lesson.findAll({
            where: { course_id: courseId },
            order: [['sort_order', 'ASC'], ['created_at', 'ASC']],
        });

        res.json({ lessons });
    } catch (error) {
        next(error);
    }
};

const getLesson = async (req, res, next) => {
    try {
        const lesson = await Lesson.findByPk(req.params.id, {
            include: [{ model: Course, as: 'course', attributes: ['id', 'title'] }],
        });

        if (!lesson) {
            return res.status(404).json({ error: 'Lesson not found.' });
        }

        // Check if user is admin or enrolled
        if (req.user.role !== 'admin') {
            const enrollment = await Enrollment.findOne({
                where: { user_id: req.user.id, course_id: lesson.course_id },
            });
            if (!enrollment) {
                return res.status(403).json({ error: 'You must be enrolled to access this lesson.' });
            }
        }

        // Generate signed URL for secure access
        const signedUrl = await storageService.generateSignedUrl(lesson.file_url);

        res.json({
            lesson: {
                ...lesson.toJSON(),
                signed_url: signedUrl,
            },
        });
    } catch (error) {
        next(error);
    }
};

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
        if (req.body.title) updates.title = req.body.title;
        if (req.body.sort_order !== undefined) updates.sort_order = req.body.sort_order;

        // If a new file is uploaded, replace the old one
        if (req.file) {
            // Delete old file
            await storageService.deleteFile(lesson.file_url);
            // Upload new file
            const { key } = await storageService.uploadFile(req.file);
            updates.file_url = key;
            updates.type = req.file.mimetype === 'application/pdf' ? 'pdf' : 'video';
        }

        await lesson.update(updates);

        res.json({ message: 'Lesson updated', lesson });
    } catch (error) {
        next(error);
    }
};

const deleteLesson = async (req, res, next) => {
    try {
        const lesson = await Lesson.findByPk(req.params.id);
        if (!lesson) {
            return res.status(404).json({ error: 'Lesson not found.' });
        }

        // Delete file from S3
        await storageService.deleteFile(lesson.file_url);

        await lesson.destroy();
        res.json({ message: 'Lesson deleted' });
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
    lessonValidation,
};
