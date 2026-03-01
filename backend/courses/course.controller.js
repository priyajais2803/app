const { body, validationResult } = require('express-validator');
const { Course, User, Enrollment, Lesson } = require('../models');

const courseValidation = [
    body('title').trim().notEmpty().withMessage('Title is required'),
    body('description').optional().trim(),
    body('price').optional().isFloat({ min: 0 }).withMessage('Price must be a positive number'),
    body('thumbnail_url').optional().trim(),
];

const createCourse = async (req, res, next) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ error: 'Validation failed', details: errors.array() });
        }

        const { title, description, price, thumbnail_url } = req.body;

        const course = await Course.create({
            title,
            description,
            price: price || 0,
            thumbnail_url,
            created_by: req.user.id,
        });

        res.status(201).json({ message: 'Course created', course });
    } catch (error) {
        next(error);
    }
};

const listCourses = async (req, res, next) => {
    try {
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 20;
        const offset = (page - 1) * limit;

        const { count, rows: courses } = await Course.findAndCountAll({
            include: [
                { model: User, as: 'creator', attributes: ['id', 'name'] },
            ],
            order: [['created_at', 'DESC']],
            limit,
            offset,
        });

        res.json({
            courses,
            pagination: {
                total: count,
                page,
                limit,
                totalPages: Math.ceil(count / limit),
            },
        });
    } catch (error) {
        next(error);
    }
};

const getCourse = async (req, res, next) => {
    try {
        const course = await Course.findByPk(req.params.id, {
            include: [
                { model: User, as: 'creator', attributes: ['id', 'name'] },
            ],
        });

        if (!course) {
            return res.status(404).json({ error: 'Course not found.' });
        }

        // Check enrollment status if user is logged in
        let isEnrolled = false;
        if (req.user) {
            const enrollment = await Enrollment.findOne({
                where: { user_id: req.user.id, course_id: course.id },
            });
            isEnrolled = !!enrollment;
        }

        // Count lessons
        const lessonCount = await Lesson.count({ where: { course_id: course.id } });

        res.json({ course, isEnrolled, lessonCount });
    } catch (error) {
        next(error);
    }
};

const updateCourse = async (req, res, next) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ error: 'Validation failed', details: errors.array() });
        }

        const course = await Course.findByPk(req.params.id);
        if (!course) {
            return res.status(404).json({ error: 'Course not found.' });
        }

        const { title, description, price, thumbnail_url } = req.body;
        const updates = {};
        if (title) updates.title = title;
        if (description !== undefined) updates.description = description;
        if (price !== undefined) updates.price = price;
        if (thumbnail_url !== undefined) updates.thumbnail_url = thumbnail_url;

        await course.update(updates);

        res.json({ message: 'Course updated', course });
    } catch (error) {
        next(error);
    }
};

const deleteCourse = async (req, res, next) => {
    try {
        const course = await Course.findByPk(req.params.id);
        if (!course) {
            return res.status(404).json({ error: 'Course not found.' });
        }

        await course.destroy();
        res.json({ message: 'Course deleted' });
    } catch (error) {
        next(error);
    }
};

module.exports = {
    createCourse,
    listCourses,
    getCourse,
    updateCourse,
    deleteCourse,
    courseValidation,
};
