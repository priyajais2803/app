const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Lesson = sequelize.define('Lesson', {
    id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true,
    },
    course_id: {
        type: DataTypes.UUID,
        allowNull: false,
    },
    title: {
        type: DataTypes.STRING(200),
        allowNull: false,
    },
    type: {
        type: DataTypes.STRING(10),   // 'video' | 'pdf'  — SQLite has no ENUM
        allowNull: false,
        validate: { isIn: [['video', 'pdf']] },
    },
    file_url: {
        type: DataTypes.STRING(500),  // stores the local filename (e.g. 1234-abc.mp4)
        allowNull: false,
    },
    sort_order: {
        type: DataTypes.INTEGER,
        defaultValue: 0,
    },
}, {
    tableName: 'lessons',
    timestamps: true,
    underscored: true,
});

module.exports = Lesson;
