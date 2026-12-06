const { pool } = require('../config/db');

const ALLOWED_TABS = new Set(['notes', 'discussion']);

const enrollInCourse = async (req, res) => {
    try {
        const userId = req.user.id;
        const courseId = req.params.courseId;

        const courseCheck = await pool.query('SELECT id FROM courses WHERE id = $1', [courseId]);
        if (courseCheck.rows.length === 0) {
            return res.status(404).json({ message: 'Course not found.' });
        }

        const insertQuery = `
            INSERT INTO enrollments (user_id, course_id)
            VALUES ($1, $2)
            RETURNING *;
        `;

        const result = await pool.query(insertQuery, [userId, courseId]);

        return res.status(201).json({
            message: 'Successfully enrolled in the course.',
            enrollment: result.rows[0],
        });
    } catch (error) {
        if (error.code === '23505') {
            return res.status(409).json({ message: 'You are already enrolled in this course.' });
        }
        console.error('Enrollment Error:', error);
        return res.status(500).json({ message: 'Internal server error during enrollment.' });
    }
};

/**
 * PATCH /api/enrollments/:courseId/last-lesson
 * Պահպանում է ուսանողի վերջին դիտված/ընտրված դասը և ակտիվ թեման (notes | discussion)։
 */
const updateLastLesson = async (req, res) => {
    try {
        const userId = req.user.id;
        const { courseId } = req.params;
        const { lessonId, tab } = req.body;

        const parsedLessonId = Number(lessonId);
        if (!Number.isInteger(parsedLessonId) || parsedLessonId <= 0) {
            return res.status(400).json({ message: 'Valid lessonId is required.' });
        }

        const normalizedTab =
            typeof tab === 'string' && ALLOWED_TABS.has(tab) ? tab : 'notes';

        // Ստուգում ենք, որ դասը պատկանում է տվյալ կուրսին
        const lessonCheck = await pool.query(
            'SELECT id FROM lessons WHERE id = $1 AND course_id = $2',
            [parsedLessonId, courseId]
        );
        if (lessonCheck.rows.length === 0) {
            return res.status(404).json({ message: 'Lesson not found in this course.' });
        }

        const updateResult = await pool.query(
            `
            UPDATE enrollments
            SET
                last_lesson_id = $1,
                last_tab = $2,
                last_accessed_at = NOW()
            WHERE user_id = $3 AND course_id = $4
            RETURNING course_id, last_lesson_id, last_tab, last_accessed_at;
            `,
            [parsedLessonId, normalizedTab, userId, courseId]
        );

        if (updateResult.rows.length === 0) {
            return res.status(404).json({ message: 'Enrollment not found for this course.' });
        }

        return res.status(200).json({
            message: 'Last visited lesson updated.',
            last_lesson_id: updateResult.rows[0].last_lesson_id,
            last_tab: updateResult.rows[0].last_tab,
        });
    } catch (error) {
        console.error('Update Last Lesson Error:', error);
        return res.status(500).json({ message: 'Internal server error.' });
    }
};

/**
 * GET /api/enrollments/my-courses
 * Վերադարձնում է ուսանողի գրանցված դասընթացները՝ առաջընթացի մետրիկաներով,
 * վերջին ընտրված դասով (last_lesson_id / last_lesson_title / last_tab)
 * և առաջին չավարտված դասով (next_lesson_id / next_lesson_title)՝ մեկ SQL հարցումով։
 */
const getMyCourses = async (req, res) => {
    try {
        const userId = req.user.id;

        const query = `
            SELECT
                c.id,
                c.title,
                c.description,
                c.category,
                c.level,
                c.tech_stack,
                c.duration_hours,
                c.created_at,
                e.enrolled_at,
                e.last_lesson_id,
                e.last_tab,
                e.last_accessed_at,
                ll.title AS last_lesson_title,
                COALESCE(lp.total_lessons_count, 0)::int AS total_lessons_count,
                COALESCE(lp.completed_lessons_count, 0)::int AS completed_lessons_count,
                nl.id AS next_lesson_id,
                nl.title AS next_lesson_title
            FROM enrollments e
            JOIN courses c ON c.id = e.course_id
            LEFT JOIN lessons ll
                ON ll.id = e.last_lesson_id AND ll.course_id = c.id
            LEFT JOIN (
                SELECT
                    l.course_id,
                    COUNT(l.id)::int AS total_lessons_count,
                    COUNT(lc.lesson_id)::int AS completed_lessons_count
                FROM lessons l
                LEFT JOIN lesson_completions lc
                    ON lc.lesson_id = l.id AND lc.user_id = $1
                GROUP BY l.course_id
            ) lp ON lp.course_id = c.id
            LEFT JOIN LATERAL (
                SELECT l.id, l.title
                FROM lessons l
                WHERE l.course_id = c.id
                  AND NOT EXISTS (
                      SELECT 1
                      FROM lesson_completions lc
                      WHERE lc.lesson_id = l.id AND lc.user_id = $1
                  )
                ORDER BY l.order_index ASC, l.id ASC
                LIMIT 1
            ) nl ON true
            WHERE e.user_id = $1
            ORDER BY e.last_accessed_at DESC, e.enrolled_at DESC;
        `;

        const result = await pool.query(query, [userId]);

        const formattedCourses = result.rows.map((row) => {
            const total = Number(row.total_lessons_count);
            const completed = Number(row.completed_lessons_count);
            const progress_percentage = total > 0 ? Math.round((completed / total) * 100) : 0;

            return {
                ...row,
                duration_hours: Number(row.duration_hours),
                total_lessons_count: total,
                completed_lessons_count: completed,
                progress_percentage,
                last_lesson_id: row.last_lesson_title ? row.last_lesson_id : null,
                last_lesson_title: row.last_lesson_title ?? null,
                last_tab: ALLOWED_TABS.has(row.last_tab) ? row.last_tab : 'notes',
                next_lesson_id: row.next_lesson_id ?? null,
                next_lesson_title: row.next_lesson_title ?? null,
            };
        });

        return res.status(200).json(formattedCourses);
    } catch (error) {
        console.error('Get My Courses Error:', error);
        return res.status(500).json({
            message: 'Internal server error while fetching enrolled courses.',
        });
    }
};

const unenrollFromCourse = async (req, res) => {
    try {
        const userId = req.user.id;
        const courseId = req.params.courseId;

        const deleteQuery = `
            DELETE FROM enrollments
            WHERE user_id = $1 AND course_id = $2
            RETURNING user_id, course_id;
        `;

        const result = await pool.query(deleteQuery, [userId, courseId]);

        if (result.rows.length === 0) {
            return res.status(404).json({ message: 'You are not enrolled in this course.' });
        }

        return res.status(200).json({ message: 'Successfully unenrolled from the course.' });
    } catch (error) {
        console.error('Unenroll Error:', error);
        return res.status(500).json({ message: 'Internal server error.' });
    }
};

module.exports = {
    enrollInCourse,
    updateLastLesson,
    getMyCourses,
    unenrollFromCourse,
};