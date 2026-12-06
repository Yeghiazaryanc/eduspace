const express = require('express');
const router = express.Router();

const {
    enrollInCourse,
    updateLastLesson,
    getMyCourses,
    unenrollFromCourse,
} = require('../controllers/enrollment.controller');
const { verifyToken, isStudent } = require('../middlewares/auth.middleware');

router.get('/my-courses', verifyToken, isStudent, getMyCourses);

router.patch('/:courseId/last-lesson', verifyToken, isStudent, updateLastLesson);

router.post('/:courseId', verifyToken, isStudent, enrollInCourse);

router.delete('/:courseId', verifyToken, isStudent, unenrollFromCourse);

module.exports = router;