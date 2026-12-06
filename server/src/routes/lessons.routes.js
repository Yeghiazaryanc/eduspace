const express = require('express');

// mergeParams: true-ն պարտադիր է, որպեսզի այս router-ը տեսնի course.routes.js-ից փոխանցվող :courseId պարամետրը
const router = express.Router({ mergeParams: true });

const {
    getLessons,
    createLesson,
    deleteLesson,
    updateLesson,
    completeLesson,
} = require('../controllers/lessons.controllers');

const { verifyToken, requireAdmin } = require('../middlewares/auth.middleware');

// ---------------------------------------------------------
// Բոլոր ռոութերն ավտոմատ սկսվում են /api/courses/:courseId/lessons -ով
// ---------------------------------------------------------

// Ստանալ տվյալ դասընթացի բոլոր դասերը (is_completed դաշտով)
// GET /api/courses/:courseId/lessons
router.get('/', verifyToken, getLessons);

// Ավելացնել նոր դաս (Միայն Ադմին)
// POST /api/courses/:courseId/lessons
router.post('/', verifyToken, requireAdmin, createLesson);

// Նշել դասը որպես ավարտված (Idempotent, ցանկացած մուտք գործած օգտատեր)
// POST /api/courses/:courseId/lessons/:lessonId/complete
router.post('/:lessonId/complete', verifyToken, completeLesson);

// Խմբագրել կոնկրետ դասը (Միայն Ադմին)
// PUT /api/courses/:courseId/lessons/:lessonId
router.put('/:lessonId', verifyToken, requireAdmin, updateLesson);

// Ջնջել կոնկրետ դասը (Միայն Ադմին)
// DELETE /api/courses/:courseId/lessons/:lessonId
router.delete('/:lessonId', verifyToken, requireAdmin, deleteLesson);

module.exports = router;