const jwt = require('jsonwebtoken');

// Ստուգում ենք, արդյոք օգտատերը համակարգում է (Authentication)
const verifyToken = (req, res, next) => {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return res.status(401).json({ message: 'Unauthorized. No token provided.' });
    }

    const token = authHeader.split(' ')[1];

    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        req.user = decoded;
        next();
    } catch (err) {
        return res.status(401).json({ message: 'Invalid or expired token.' });
    }
};

// Ընտրովի Authentication (Public Catalog-ի համար).
// Եթե օգտատերը լոգին է եղած, ստանում է is_liked_by_user-ը, եթե Guest է՝ շարունակում է առանց 401-ի
const optionalVerifyToken = (req, res, next) => {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        req.user = null;
        return next();
    }

    const token = authHeader.split(' ')[1];

    try {
        req.user = jwt.verify(token, process.env.JWT_SECRET);
    } catch {
        req.user = null;
    }

    return next();
};

// Ստուգում ենք, արդյոք օգտատերը Admin է (Authorization)
const requireAdmin = (req, res, next) => {
    if (req.user.role !== 'admin') {
        return res.status(403).json({ message: 'Forbidden. Admins only.' });
    }
    next();
};

// Ստուգում է, արդյոք յուզերը ՈՒՍԱՆՈՂ է
const isStudent = (req, res, next) => {
    if (req.user.role !== 'student') {
        return res.status(403).json({ message: 'Forbidden. Students only.' });
    }
    next();
};

module.exports = { verifyToken, optionalVerifyToken, requireAdmin, isStudent };