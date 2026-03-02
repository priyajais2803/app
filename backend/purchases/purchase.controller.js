const { Enrollment, Course } = require('../models');

// ─── POST /api/courses/:courseId/enroll ─────────────────────────────────────
const enrollInCourse = async (req, res, next) => {
    try {
        const { courseId } = req.params;

        const course = await Course.findByPk(courseId);
        if (!course) {
            return res.status(404).json({ error: 'Course not found.' });
        }

        // Check for existing enrollment
        const existing = await Enrollment.findOne({
            where: { user_id: req.user.id, course_id: courseId },
        });
        if (existing) {
            return res.status(409).json({ error: 'You are already enrolled in this course.' });
        }

        const enrollment = await Enrollment.create({
            user_id: req.user.id,
            course_id: courseId,
            enrolled_at: new Date(),
        });

        res.status(201).json({ message: 'Enrolled successfully.', enrollment });
    } catch (error) {
        next(error);
    }
};

// ─── GET /api/enrollments ────────────────────────────────────────────────────
const listEnrollments = async (req, res, next) => {
    try {
        const enrollments = await Enrollment.findAll({
            where: { user_id: req.user.id },
            include: [{ model: Course, as: 'course', attributes: ['id', 'title', 'description', 'price', 'thumbnail_url'] }],
            order: [['enrolled_at', 'DESC']],
        });

        res.json({ enrollments });
    } catch (error) {
        next(error);
    }
};

// ─── GET /api/courses/:courseId/enroll/check ────────────────────────────────
const checkEnrollment = async (req, res, next) => {
    try {
        const { courseId } = req.params;

        const course = await Course.findByPk(courseId);
        if (!course) {
            return res.status(404).json({ error: 'Course not found.' });
        }

        const enrollment = await Enrollment.findOne({
            where: { user_id: req.user.id, course_id: courseId },
        });

        res.json({ enrolled: !!enrollment });
    } catch (error) {
        next(error);
    }
};

// ─── DELETE /api/courses/:courseId/enroll ───────────────────────────────────
// Admin can unenroll any student; a student can unenroll themselves
const unenroll = async (req, res, next) => {
    try {
        const { courseId } = req.params;

        // Determine whose enrollment to delete
        // Admin can pass ?userId=xxx; students always target themselves
        const targetUserId =
            req.user.role === 'admin' && req.query.userId
                ? req.query.userId
                : req.user.id;

        const enrollment = await Enrollment.findOne({
            where: { user_id: targetUserId, course_id: courseId },
        });

        if (!enrollment) {
            return res.status(404).json({ error: 'Enrollment not found.' });
        }

        await enrollment.destroy();
        res.json({ message: 'Unenrolled successfully.' });
    } catch (error) {
        next(error);
    }
};

module.exports = {
    enrollInCourse,
    listEnrollments,
    checkEnrollment,
    unenroll,
};
