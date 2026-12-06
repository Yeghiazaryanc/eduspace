const express = require('express');
const { verifyToken, requireAdmin } = require('../middlewares/auth.middleware');
const { getAdminStats } = require('../controllers/admin.controller');

const router = express.Router();

// Այս router-ի բոլոր էնդփոինթները պաշտպանված են Authentication + Admin RBAC շղթայով
router.get('/stats', verifyToken, requireAdmin, getAdminStats);

module.exports = router;