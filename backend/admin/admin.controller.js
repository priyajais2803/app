const { User, Course, Enrollment } = require('../models');

// ─── GET /api/admin/stats ────────────────────────────────────────────────────
const getStats = async (req, res, next) => {
    try {
        const [totalUsers, totalCourses, totalEnrollments] = await Promise.all([
            User.count(),
            Course.count(),
            Enrollment.count(),
        ]);

        res.json({
            stats: {
                totalUsers,
                totalCourses,
                totalEnrollments,
            },
        });
    } catch (error) {
        next(error);
    }
};

// ─── GET /api/admin/enrollments ──────────────────────────────────────────────
// Paginated list of ALL enrollments across the platform
const listAllEnrollments = async (req, res, next) => {
    try {
        const page = Math.max(1, parseInt(req.query.page) || 1);
        const limit = Math.min(100, parseInt(req.query.limit) || 20);
        const offset = (page - 1) * limit;

        const { count, rows: enrollments } = await Enrollment.findAndCountAll({
            include: [
                {
                    model: User,
                    as: 'user',
                    attributes: ['id', 'name', 'email', 'role'],
                },
                {
                    model: Course,
                    as: 'course',
                    attributes: ['id', 'title', 'price'],
                },
            ],
            order: [['enrolled_at', 'DESC']],
            limit,
            offset,
        });

        res.json({
            enrollments,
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

// ─── GET /api/admin/users/:id ────────────────────────────────────────────────
// Detailed view of a user including their course enrollments
const getUserDetail = async (req, res, next) => {
    try {
        const user = await User.findByPk(req.params.id, {
            attributes: { exclude: ['password_hash'] },
        });

        if (!user) {
            return res.status(404).json({ error: 'User not found.' });
        }

        const enrollments = await Enrollment.findAll({
            where: { user_id: req.params.id },
            include: [
                {
                    model: Course,
                    as: 'course',
                    attributes: ['id', 'title', 'description', 'price', 'thumbnail_url'],
                },
            ],
            order: [['enrolled_at', 'DESC']],
        });

        res.json({ user, enrollments });
    } catch (error) {
        next(error);
    }
};

module.exports = {
    getStats,
    listAllEnrollments,
    getUserDetail,
};
