const sequelize = require('../config/database');
const User = require('./User');
const Course = require('./Course');
const Lesson = require('./Lesson');
const Enrollment = require('./Enrollment');

// Associations
// User -> Course (creator)
User.hasMany(Course, { foreignKey: 'created_by', as: 'createdCourses' });
Course.belongsTo(User, { foreignKey: 'created_by', as: 'creator' });

// Course -> Lesson
Course.hasMany(Lesson, { foreignKey: 'course_id', as: 'lessons', onDelete: 'CASCADE' });
Lesson.belongsTo(Course, { foreignKey: 'course_id', as: 'course' });

// User <-> Course (enrollment)
User.belongsToMany(Course, { through: Enrollment, foreignKey: 'user_id', otherKey: 'course_id', as: 'enrolledCourses' });
Course.belongsToMany(User, { through: Enrollment, foreignKey: 'course_id', otherKey: 'user_id', as: 'enrolledStudents' });

// Direct enrollment associations for querying
User.hasMany(Enrollment, { foreignKey: 'user_id', as: 'enrollments' });
Enrollment.belongsTo(User, { foreignKey: 'user_id', as: 'user' });
Course.hasMany(Enrollment, { foreignKey: 'course_id', as: 'courseEnrollments' });
Enrollment.belongsTo(Course, { foreignKey: 'course_id', as: 'course' });

module.exports = {
    sequelize,
    User,
    Course,
    Lesson,
    Enrollment,
};
