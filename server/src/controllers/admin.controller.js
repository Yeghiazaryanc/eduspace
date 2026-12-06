const { pool } = require('../config/db');

/**
 * GET /api/admin/stats
 * Վերադարձնում է հարթակի հիմնական KPI թվերը մեկ SQL round-trip-ով։
 */
const getAdminStats = async (req, res, next) => {
    try {
        // 4 scalar subquery մեկ հարցման մեջ՝ խնայում ենք ցանցային round-trip-երը
        // և Connection Pool-ից զբաղեցնում ընդամենը 1 կապ՝ 4-ի փոխարեն։
        // ::int cast-ը պարտադիր է, քանի որ PostgreSQL-ի COUNT()-ը վերադարձնում է BIGINT,
        // որը node-postgres (pg)-ն JavaScript-ում տալիս է որպես string ("12"):
        const { rows } = await pool.query(`
            SELECT
                (SELECT COUNT(*)::int FROM courses) AS total_courses,
                (SELECT COUNT(*)::int FROM users WHERE role = 'student') AS total_students,
                (SELECT COUNT(*)::int FROM lessons) AS total_lessons,
                (SELECT COUNT(*)::int FROM enrollments) AS total_enrollments
        `);

        return res.status(200).json(rows[0]);
    } catch (error) {
        return next(error);
    }
};

module.exports = {
    getAdminStats,
};