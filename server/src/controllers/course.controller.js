const { pool } = require('../config/db');

const ALLOWED_CATEGORIES = ['Frontend', 'Backend', 'System Design', 'DevOps', 'CS Core'];
const ALLOWED_LEVELS = ['Beginner', 'Intermediate', 'Advanced'];

/**
 * Վալիդացիայի helper՝ DRY պահելու համար createCourse և updateCourse-ի միջև։
 * Կանխում է անվավեր տվյալները նախքան SQL հարցումը (Defense-in-Depth)։
 */
const validateCourseMetadata = ({ category, level, tech_stack, duration_hours }) => {
    const normalizedCategory = category !== undefined ? String(category).trim() : 'Backend';
    if (!ALLOWED_CATEGORIES.includes(normalizedCategory)) {
        return {
            error: `Invalid category. Allowed values: ${ALLOWED_CATEGORIES.join(', ')}`,
        };
    }

    const normalizedLevel = level !== undefined ? String(level).trim() : 'Intermediate';
    if (!ALLOWED_LEVELS.includes(normalizedLevel)) {
        return {
            error: `Invalid level. Allowed values: ${ALLOWED_LEVELS.join(', ')}`,
        };
    }

    let normalizedTechStack = [];
    if (tech_stack !== undefined) {
        if (!Array.isArray(tech_stack)) {
            return { error: 'tech_stack must be an array of strings.' };
        }
        normalizedTechStack = tech_stack
            .map((item) => (typeof item === 'string' ? item.trim() : ''))
            .filter(Boolean);
    }

    let normalizedDuration = 10.0;
    if (duration_hours !== undefined) {
        const parsed = Number(duration_hours);
        // NUMERIC(4,1) սյունակի առավելագույն արժեքը 999.9 է
        if (!Number.isFinite(parsed) || parsed <= 0 || parsed > 999.9) {
            return { error: 'duration_hours must be a positive number up to 999.9.' };
        }
        normalizedDuration = Math.round(parsed * 10) / 10;
    }

    return {
        data: {
            category: normalizedCategory,
            level: normalizedLevel,
            tech_stack: normalizedTechStack,
            duration_hours: normalizedDuration,
        },
    };
};

const createCourse = async (req, res) => {
    try {
        const { title, description, category, level, tech_stack, duration_hours } = req.body;

        if (!title || !title.trim() || !description || !description.trim()) {
            return res.status(400).json({ message: 'Title and description are required.' });
        }

        const metaValidation = validateCourseMetadata({
            category,
            level,
            tech_stack,
            duration_hours,
        });
        if (metaValidation.error) {
            return res.status(400).json({ message: metaValidation.error });
        }

        const {
            category: validCategory,
            level: validLevel,
            tech_stack: validTechStack,
            duration_hours: validDuration,
        } = metaValidation.data;

        const insertQuery = `
            INSERT INTO courses (title, description, category, level, tech_stack, duration_hours)
            VALUES ($1, $2, $3, $4, $5, $6)
            RETURNING *;
        `;

        const result = await pool.query(insertQuery, [
            title.trim(),
            description.trim(),
            validCategory,
            validLevel,
            validTechStack,
            validDuration,
        ]);

        const created = result.rows[0];

        return res.status(201).json({
            message: 'Course created successfully.',
            course: {
                ...created,
                duration_hours: Number(created.duration_hours),
            },
        });
    } catch (error) {
        console.error('Create Course Error:', error);
        return res.status(500).json({ message: 'Internal server error while creating course.' });
    }
};

const getCourses = async (req, res) => {
    try {
        const userId = req.user ? req.user.id : null;
        const { search, category, level } = req.query;

        // Դինամիկ, բայց 100% Parameterized WHERE պայմաններ (SQL Injection-ից պաշտպանված)
        const values = [userId];
        const conditions = [];

        if (search && String(search).trim() !== '') {
            values.push(`%${String(search).trim()}%`);
            const idx = values.length;
            conditions.push(`(c.title ILIKE $${idx} OR c.description ILIKE $${idx})`);
        }

        if (category && String(category).trim() !== '' && String(category).trim() !== 'All') {
            values.push(String(category).trim());
            conditions.push(`c.category = $${values.length}`);
        }

        if (level && String(level).trim() !== '' && String(level).trim() !== 'All') {
            values.push(String(level).trim());
            conditions.push(`c.level = $${values.length}`);
        }

        const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

        // Scalar subqueries՝ Cartesian Product-ից խուսափելու համար, ::int cast՝ ուղիղ Integer ստանալու համար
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
                (SELECT COUNT(*)::int FROM enrollments e WHERE e.course_id = c.id) AS students_count,
                (SELECT COUNT(*)::int FROM course_likes cl WHERE cl.course_id = c.id) AS likes_count,
                (SELECT COUNT(*)::int FROM comments cm WHERE cm.course_id = c.id) AS comments_count,
                (SELECT COUNT(*)::int FROM lessons l WHERE l.course_id = c.id) AS lessons_count,
                EXISTS (
                    SELECT 1
                    FROM course_likes cl
                    WHERE cl.course_id = c.id AND cl.user_id = $1
                ) AS is_liked_by_user
            FROM courses c
            ${whereClause}
            ORDER BY c.created_at DESC, c.id DESC;
        `;

        const result = await pool.query(query, values);

        const formattedCourses = result.rows.map((course) => ({
            ...course,
            duration_hours: Number(course.duration_hours),
            lessons_count: Number(course.lessons_count),
            students_count: Number(course.students_count),
            likes_count: Number(course.likes_count),
            comments_count: Number(course.comments_count),
            // Backward-compatible aliases գոյություն ունեցող Frontend կոդի համար
            enrolled_count: Number(course.students_count),
            total_likes: Number(course.likes_count),
        }));

        return res.status(200).json(formattedCourses);
    } catch (error) {
        console.error('Fetch Courses Error:', error);
        return res.status(500).json({ message: 'Internal server error' });
    }
};

const toggleLikeCourse = async (req, res) => {
    try {
        const courseId = req.params.id;
        const userId = req.user.id;

        const checkQuery = 'SELECT 1 FROM course_likes WHERE user_id = $1 AND course_id = $2';
        const checkResult = await pool.query(checkQuery, [userId, courseId]);

        let isLiked = false;

        if (checkResult.rows.length > 0) {
            await pool.query(
                'DELETE FROM course_likes WHERE user_id = $1 AND course_id = $2',
                [userId, courseId]
            );
            isLiked = false;
        } else {
            await pool.query(
                'INSERT INTO course_likes (user_id, course_id) VALUES ($1, $2) ON CONFLICT DO NOTHING',
                [userId, courseId]
            );
            isLiked = true;
        }

        const countResult = await pool.query(
            'SELECT COUNT(*)::int AS total FROM course_likes WHERE course_id = $1',
            [courseId]
        );
        const totalLikes = countResult.rows[0].total;

        return res.status(200).json({
            message: isLiked ? 'Course liked' : 'Course unliked',
            isLiked,
            totalLikes,
        });
    } catch (error) {
        console.error('Toggle Like Error:', error);
        return res.status(500).json({ message: 'Internal server error' });
    }
};

const getCourseById = async (req, res) => {
    try {
        const { id } = req.params;
        const userId = req.user.id;
        const userRole = req.user.role;

        const courseResult = await pool.query('SELECT * FROM courses WHERE id = $1', [id]);

        if (courseResult.rows.length === 0) {
            return res.status(404).json({ message: 'Course not found' });
        }

        const course = courseResult.rows[0];

        if (userRole === 'student') {
            const enrollResult = await pool.query(
                'SELECT 1 FROM enrollments WHERE user_id = $1 AND course_id = $2',
                [userId, id]
            );

            if (enrollResult.rows.length === 0) {
                return res.status(403).json({
                    message: 'Access Denied: You must enroll to view this course content.',
                });
            }
        }

        return res.status(200).json({
            ...course,
            duration_hours: Number(course.duration_hours),
        });
    } catch (error) {
        console.error('Get Single Course Error:', error);
        return res.status(500).json({ message: 'Internal server error' });
    }
};

const updateCourse = async (req, res) => {
    try {
        const { id } = req.params;
        const { title, description, category, level, tech_stack, duration_hours } = req.body;

        if (!title || !title.trim() || !description || !description.trim()) {
            return res.status(400).json({ message: 'Title and description are required.' });
        }

        // Նախ ստուգում ենք առկա կուրսը, որպեսզի չփոխանցված metadata դաշտերը պահպանեն հին արժեքները
        const existingResult = await pool.query('SELECT * FROM courses WHERE id = $1', [id]);
        if (existingResult.rows.length === 0) {
            return res.status(404).json({ message: 'Course not found.' });
        }
        const existing = existingResult.rows[0];

        const metaValidation = validateCourseMetadata({
            category: category !== undefined ? category : existing.category,
            level: level !== undefined ? level : existing.level,
            tech_stack: tech_stack !== undefined ? tech_stack : existing.tech_stack,
            duration_hours:
                duration_hours !== undefined ? duration_hours : Number(existing.duration_hours),
        });

        if (metaValidation.error) {
            return res.status(400).json({ message: metaValidation.error });
        }

        const {
            category: validCategory,
            level: validLevel,
            tech_stack: validTechStack,
            duration_hours: validDuration,
        } = metaValidation.data;

        const query = `
            UPDATE courses
            SET
                title = $1,
                description = $2,
                category = $3,
                level = $4,
                tech_stack = $5,
                duration_hours = $6
            WHERE id = $7
            RETURNING *;
        `;

        const result = await pool.query(query, [
            title.trim(),
            description.trim(),
            validCategory,
            validLevel,
            validTechStack,
            validDuration,
            id,
        ]);

        const updated = result.rows[0];

        return res.status(200).json({
            message: 'Course updated successfully',
            course: {
                ...updated,
                duration_hours: Number(updated.duration_hours),
            },
        });
    } catch (error) {
        console.error('Update Course Error:', error);
        return res.status(500).json({ message: 'Internal server error' });
    }
};

const deleteCourse = async (req, res) => {
    try {
        const { id } = req.params;

        const result = await pool.query('DELETE FROM courses WHERE id = $1 RETURNING id;', [id]);

        if (result.rows.length === 0) {
            return res.status(404).json({ message: 'Course not found.' });
        }

        return res.status(200).json({ message: 'Course deleted successfully' });
    } catch (error) {
        console.error('Delete Course Error:', error);
        return res.status(500).json({ message: 'Internal server error' });
    }
};

module.exports = {
    createCourse,
    getCourses,
    toggleLikeCourse,
    getCourseById,
    updateCourse,
    deleteCourse,
};