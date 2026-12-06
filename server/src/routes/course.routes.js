const express = require('express');
const router = express.Router();

const {
    createCourse,
    getCourses,
    toggleLikeCourse,
    getCourseById,
    updateCourse,
    deleteCourse,
} = require('../controllers/course.controller');
const {
    verifyToken,
    optionalVerifyToken,
    requireAdmin,
} = require('../middlewares/auth.middleware');

const commentRoutes = require('./comments.routes');
const lessonRoutes = require('./lessons.routes');

// --- NESTED ROUTERS ---
router.use('/:courseId/comments', commentRoutes);
router.use('/:courseId/lessons', lessonRoutes);

// --- COURSE CORE ROUTES ---
router.post('/', verifyToken, requireAdmin, createCourse);

// Public + Auth-aware Catalog
router.get('/', optionalVerifyToken, getCourses);

router.get('/:id', verifyToken, getCourseById);

router.post('/:id/like', verifyToken, toggleLikeCourse);

router.put('/:id', verifyToken, requireAdmin, updateCourse);

router.delete('/:id', verifyToken, requireAdmin, deleteCourse);

module.exports = router;