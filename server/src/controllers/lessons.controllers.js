const { pool } = require('../config/db');

/**
 * GET /api/courses/:courseId/lessons
 * Վերադարձնում է դասընթացի պլեյլիստը՝ յուրաքանչյուր դասի համար ներառելով
 * մուտք գործած օգտատիրոջ is_completed (boolean) կարգավիճակը։
 */
const getLessons = async (req, res) => {
    try {
        const { courseId } = req.params;
        const userId = req.user.id;
        const userRole = req.user.role;

        if (userRole === 'student') {
            const enrollCheck = await pool.query(
                'SELECT 1 FROM enrollments WHERE user_id = $1 AND course_id = $2',
                [userId, courseId]
            );
            if (enrollCheck.rows.length === 0) {
                return res.status(403).json({
                    message: 'Access Denied: You are not enrolled in this course.',
                });
            }
        }

        const result = await pool.query(
            `
            SELECT
                l.id,
                l.course_id,
                l.title,
                l.video_url,
                l.content,
                l.order_index,
                l.created_at,
                (lc.id IS NOT NULL) AS is_completed
            FROM lessons l
            LEFT JOIN lesson_completions lc
                ON lc.lesson_id = l.id AND lc.user_id = $2
            WHERE l.course_id = $1
            ORDER BY l.order_index ASC, l.id ASC;
            `,
            [courseId, userId]
        );

        return res.status(200).json(result.rows);
    } catch (error) {
        console.error('Get Lessons Error:', error);
        return res.status(500).json({ message: 'Internal server error' });
    }
};

/**
 * POST /api/courses/:courseId/lessons/:lessonId/complete
 * Idempotent endpoint. YouTube Player-ից մի քանի անգամ կանչվելիս սխալ չի տալիս
 * (ON CONFLICT DO NOTHING) և վերադարձնում է դասընթացի թարմացված առաջընթացը։
 */
const completeLesson = async (req, res) => {
    try {
        const { courseId, lessonId } = req.params;
        const userId = req.user.id;
        const userRole = req.user.role;

        // 1. Ստուգում ենք, որ դասը գոյություն ունի և իրականում պատկանում է տվյալ կուրսին (IDOR պաշտպանություն)
        const lessonCheck = await pool.query(
            'SELECT id FROM lessons WHERE id = $1 AND course_id = $2',
            [lessonId, courseId]
        );
        if (lessonCheck.rows.length === 0) {
            return res.status(404).json({ message: 'Lesson not found in this course.' });
        }

        // 2. Ուսանողը պետք է գրանցված լինի կուրսին՝ դասը ավարտած նշելու համար
        if (userRole === 'student') {
            const enrollCheck = await pool.query(
                'SELECT 1 FROM enrollments WHERE user_id = $1 AND course_id = $2',
                [userId, courseId]
            );
            if (enrollCheck.rows.length === 0) {
                return res.status(403).json({
                    message: 'Access Denied: You must be enrolled in this course.',
                });
            }
        }

        // 3. Idempotent գրանցում UNIQUE(user_id, lesson_id) սահմանափակման վրա
        await pool.query(
            `
            INSERT INTO lesson_completions (user_id, lesson_id)
            VALUES ($1, $2)
            ON CONFLICT (user_id, lesson_id) DO NOTHING;
            `,
            [userId, lessonId]
        );

        // 4. Հաշվում ենք թարմացված առաջընթացը մեկ SQL հարցմամբ
        const progressResult = await pool.query(
            `
            SELECT
                COUNT(l.id)::int AS total_lessons_count,
                COUNT(lc.lesson_id)::int AS completed_lessons_count
            FROM lessons l
            LEFT JOIN lesson_completions lc
                ON lc.lesson_id = l.id AND lc.user_id = $1
            WHERE l.course_id = $2;
            `,
            [userId, courseId]
        );

        const { total_lessons_count, completed_lessons_count } = progressResult.rows[0];
        const progress_percentage =
            total_lessons_count > 0
                ? Math.round((completed_lessons_count / total_lessons_count) * 100)
                : 0;

        return res.status(200).json({
            completed_lessons_count,
            total_lessons_count,
            progress_percentage,
        });
    } catch (error) {
        console.error('Complete Lesson Error:', error);
        return res.status(500).json({ message: 'Internal server error' });
    }
};

const createLesson = async (req, res) => {
    const client = await pool.connect();

    try {
        const { courseId } = req.params;
        const { title, video_url, content, order_index } = req.body;

        if (!title || title.trim() === '') {
            return res.status(400).json({ message: 'Lesson title is required.' });
        }

        await client.query('BEGIN');

        const lessonQuery = `
            INSERT INTO lessons (course_id, title, video_url, content, order_index)
            VALUES ($1, $2, $3, $4, $5)
            RETURNING *;
        `;
        const result = await client.query(lessonQuery, [
            courseId,
            title.trim(),
            video_url?.trim() || null,
            content?.trim() || null,
            order_index ?? 0,
        ]);
        const newLesson = result.rows[0];

        const courseInfo = await client.query('SELECT title FROM courses WHERE id = $1', [courseId]);
        const courseTitle = courseInfo.rows[0]?.title || 'Course';

        // Fan-out ծանուցումների Bulk Insert՝ unnest-ով (1 հարցում N-ի փոխարեն)
        const enrolledUsers = await client.query(
            'SELECT user_id FROM enrollments WHERE course_id = $1',
            [courseId]
        );

        if (enrolledUsers.rows.length > 0) {
            const message = `A new lesson has been added to the "${courseTitle}" course.`;
            const userIds = enrolledUsers.rows.map((row) => row.user_id);

            await client.query(
                `
                INSERT INTO notifications (user_id, course_id, message)
                SELECT unnest($1::int[]), $2, $3;
                `,
                [userIds, courseId, message]
            );
        }

        await client.query('COMMIT');

        return res.status(201).json({
            message: 'Lesson created successfully',
            lesson: newLesson,
        });
    } catch (error) {
        await client.query('ROLLBACK');
        console.error('Create Lesson Error:', error);
        return res.status(500).json({ message: 'Internal server error' });
    } finally {
        client.release();
    }
};

const deleteLesson = async (req, res) => {
    try {
        const { courseId, lessonId } = req.params;
        const userRole = req.user.role;

        if (userRole !== 'admin') {
            return res.status(403).json({
                message: 'Forbidden: Only administrators can delete lessons.',
            });
        }

        const result = await pool.query(
            'DELETE FROM lessons WHERE id = $1 AND course_id = $2 RETURNING id;',
            [lessonId, courseId]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({ message: 'Lesson not found.' });
        }

        return res.status(200).json({ message: 'Lesson deleted successfully.' });
    } catch (error) {
        console.error('Delete Lesson Error:', error);
        return res.status(500).json({ message: 'Internal server error' });
    }
};

const updateLesson = async (req, res) => {
    try {
        const { courseId, lessonId } = req.params;
        const { title, video_url, content, order_index } = req.body;
        const userRole = req.user.role;

        if (userRole !== 'admin') {
            return res.status(403).json({
                message: 'Forbidden: Only administrators can update lessons.',
            });
        }

        if (!title || title.trim() === '') {
            return res.status(400).json({
                message: 'Lesson title is required and cannot be empty.',
            });
        }

        const query = `
            UPDATE lessons
            SET
                title = $1,
                video_url = NULLIF($2, ''),
                content = NULLIF($3, ''),
                order_index = COALESCE($4, order_index)
            WHERE id = $5 AND course_id = $6
            RETURNING *;
        `;

        const result = await pool.query(query, [
            title.trim(),
            video_url?.trim() || null,
            content?.trim() || null,
            order_index ?? null,
            lessonId,
            courseId,
        ]);

        if (result.rows.length === 0) {
            return res.status(404).json({ message: 'Lesson not found.' });
        }

        return res.status(200).json({
            message: 'Lesson updated successfully.',
            lesson: result.rows[0],
        });
    } catch (error) {
        console.error('Update Lesson Error:', error);
        return res.status(500).json({ message: 'Internal server error' });
    }
};

module.exports = {
    getLessons,
    completeLesson,
    createLesson,
    deleteLesson,
    updateLesson,
};