const { body, validationResult } = require('express-validator');
const { Op } = require('sequelize');
const { User } = require('../models');

// ─── GET /api/users/profile ─────────────────────────────────────────────────
const getProfile = async (req, res, next) => {
    try {
        res.json({ user: req.user });
    } catch (error) {
        next(error);
    }
};

// ─── Validation for profile update ──────────────────────────────────────────
const updateProfileValidation = [
    body('name')
        .optional()
        .trim()
        .notEmpty()
        .withMessage('Name cannot be empty'),
    body('avatar_url')
        .optional()
        .isURL()
        .withMessage('avatar_url must be a valid URL'),
];

// ─── PUT /api/users/profile ──────────────────────────────────────────────────
const updateProfile = async (req, res, next) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ error: 'Validation failed', details: errors.array() });
        }

        const { name, avatar_url } = req.body;
        const updates = {};
        if (name !== undefined) updates.name = name;
        if (avatar_url !== undefined) updates.avatar_url = avatar_url;

        if (Object.keys(updates).length === 0) {
            return res.status(400).json({ error: 'No fields to update.' });
        }

        await User.update(updates, { where: { id: req.user.id } });

        const updatedUser = await User.findByPk(req.user.id, {
            attributes: { exclude: ['password_hash'] },
        });

        res.json({ message: 'Profile updated successfully.', user: updatedUser });
    } catch (error) {
        next(error);
    }
};

// ─── GET /api/users  (admin only, paginated + filterable) ───────────────────
const listUsers = async (req, res, next) => {
    try {
        const page  = Math.max(1, parseInt(req.query.page)  || 1);
        const limit = Math.min(100, parseInt(req.query.limit) || 20);
        const offset = (page - 1) * limit;

        // Build dynamic where clause
        const where = {};
        if (req.query.search) {
            const term = `%${req.query.search}%`;
            where[Op.or] = [
                { name:  { [Op.iLike]: term } },
                { email: { [Op.iLike]: term } },
            ];
        }
        if (req.query.role && ['admin', 'student'].includes(req.query.role)) {
            where.role = req.query.role;
        }

        const { count, rows: users } = await User.findAndCountAll({
            where,
            attributes: { exclude: ['password_hash'] },
            order: [['created_at', 'DESC']],
            limit,
            offset,
        });

        res.json({
            users,
            pagination: {
                total:      count,
                page,
                limit,
                totalPages: Math.ceil(count / limit),
            },
        });
    } catch (error) {
        next(error);
    }
};

// ─── GET /api/users/:id  (admin only) ───────────────────────────────────────
const getUserById = async (req, res, next) => {
    try {
        const user = await User.findByPk(req.params.id, {
            attributes: { exclude: ['password_hash'] },
        });

        if (!user) {
            return res.status(404).json({ error: 'User not found.' });
        }

        res.json({ user });
    } catch (error) {
        next(error);
    }
};

// ─── DELETE /api/users/:id  (admin only) ────────────────────────────────────
const deleteUser = async (req, res, next) => {
    try {
        // Prevent admin from deleting their own account via this endpoint
        if (req.params.id === req.user.id) {
            return res.status(400).json({
                error: 'You cannot delete your own admin account.',
            });
        }

        const user = await User.findByPk(req.params.id);
        if (!user) {
            return res.status(404).json({ error: 'User not found.' });
        }

        await user.destroy();
        res.json({ message: 'User deleted successfully.' });
    } catch (error) {
        next(error);
    }
};

module.exports = {
    getProfile,
    updateProfile,
    updateProfileValidation,
    listUsers,
    getUserById,
    deleteUser,
};
