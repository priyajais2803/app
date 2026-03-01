const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Course = sequelize.define('Course', {
    id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true,
    },
    title: {
        type: DataTypes.STRING(200),
        allowNull: false,
    },
    description: {
        type: DataTypes.TEXT,
        allowNull: true,
    },
    price: {
        type: DataTypes.DECIMAL(10, 2),
        allowNull: false,
        defaultValue: 0,
    },
    thumbnail_url: {
        type: DataTypes.STRING(500),
        allowNull: true,
    },
    created_by: {
        type: DataTypes.UUID,
        allowNull: false,
    },
}, {
    tableName: 'courses',
    timestamps: true,
    underscored: true,
});

module.exports = Course;
