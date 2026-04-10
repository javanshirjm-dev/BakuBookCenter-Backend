const jwt = require('jsonwebtoken');
const User = require('../models/User'); // Adjust path to your User model if needed

// Protect routes - verifies the token
const protect = async (req, res, next) => {
    let token;

    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
        try {
            token = req.headers.authorization.split(' ')[1];
            const decoded = jwt.verify(token, process.env.JWT_SECRET);

            // Get user from token, but DO NOT include the password
            req.user = await User.findById(decoded.id).select('-password');
            next();
        } catch (error) {
            console.error(error);
            res.status(401).json({ message: 'Not authorized, token failed' });
        }
    }

    if (!token) {
        res.status(401).json({ message: 'Not authorized, no token' });
    }
};

// Admin middleware - checks if the verified user has the admin role
const admin = (req, res, next) => {
    if (req.user && req.user.role === 'admin') {
        next();
    } else {
        res.status(403).json({ message: 'Not authorized as an admin' });
    }
};

const authorizeRoles = (...allowedRoles) => {
    return (req, res, next) => {
        // req.user is populated by the 'protect' middleware
        if (!req.user || !allowedRoles.includes(req.user.role)) {
            return res.status(403).json({
                message: `Role (${req.user?.role}) is not allowed to access this resource.`
            });
        }
        next();
    };
};

module.exports = { protect, admin, authorizeRoles };
