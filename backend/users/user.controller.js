const { body, validationResult } = require('express-validator');
const { User } = require('../models');

const getProfile = async (req, res, next) => {
    try {
        res.json({ user: req.user });
    } catch (error) {
        next(error);
    }
};

const updateProfileValidation = [
    body('name').optional().trim().notEmpty().withMessage('Name cannot be empty'),
];

const updateProfile = async (req, res, next) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ error: 'Validation failed', details: errors.array() });
        }

        const { name, avatar_url } = req.body;
        const updates = {};
        if (name) updates.name = name;
        if (avatar_url !== undefined) updates.avatar_url = avatar_url;

        await User.update(updates, { where: { id: req.user.id } });

        const updatedUser = await User.findByPk(req.user.id, {
            attributes: { exclude: ['password_hash'] },
        });

        res.json({ message: 'Profile updated', user: updatedUser });
    } catch (error) {
        next(error);
    }
};

const listUsers = async (req, res, next) => {
    try {
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 20;
        const offset = (page - 1) * limit;

        const { count, rows: users } = await User.findAndCountAll({
            attributes: { exclude: ['password_hash'] },
            order: [['created_at', 'DESC']],
            limit,
            offset,
        });

        res.json({
            users,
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

module.exports = {
    getProfile,
    updateProfile,
    updateProfileValidation,
    listUsers,
};
