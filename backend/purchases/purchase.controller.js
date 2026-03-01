const { Enrollment, Course } = require('../models');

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
        });

        res.status(201).json({ message: 'Enrolled successfully', enrollment });
    } catch (error) {
        next(error);
    }
};

const listEnrollments = async (req, res, next) => {
    try {
        const enrollments = await Enrollment.findAll({
            where: { user_id: req.user.id },
            include: [
                { model: Course, as: 'course' },
            ],
            order: [['enrolled_at', 'DESC']],
        });

        res.json({ enrollments });
    } catch (error) {
        next(error);
    }
};

module.exports = {
    enrollInCourse,
    listEnrollments,
};
