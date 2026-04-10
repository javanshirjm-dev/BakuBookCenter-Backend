// backend/routes/auth.js
const express = require('express');
const router = express.Router();
const User = require('../models/User');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const { forgotPassword } = require('../controller/forgotPasswordController');
const { resetPassword } = require('../controller/resetPasswordController');

// REGISTER ROUTE
router.post('/register', async (req, res) => {
    try {
        const { name, email, password } = req.body;

        // 1. Password Strength Validation
        if (password.length < 8) {
            return res.status(400).json({ message: "Password must be at least 8 characters long" });
        }
        const passwordRegex = /^(?=.*[A-Za-z])(?=.*\d)/;
        if (!passwordRegex.test(password)) {
            return res.status(400).json({ message: "Password must contain at least one letter and one number" });
        }

        // 2. Check if user already exists
        const userExists = await User.findOne({ email });
        if (userExists) return res.status(400).json({ message: "Email already in use" });

        // 3. Create new user
        const user = await User.create({ name, email, password });

        // 4. Generate Token for Auto-Login
        const token = jwt.sign(
            { id: user._id, role: user.role },
            process.env.JWT_SECRET || "fallback_secret_key",
            { expiresIn: '1d' }
        );

        // 5. Send back the token and user data
        res.status(201).json({
            message: "User registered successfully",
            token,
            user: { _id: user._id, name: user.name, email: user.email, role: user.role }
        });

    } catch (err) {
        console.error("Register Error:", err);
        res.status(500).json({ message: "Server error", error: err.message });
    }
});

// LOGIN ROUTE
router.post('/login', async (req, res) => {
    try {
        const { email, password } = req.body;

        const user = await User.findOne({ email });
        if (!user) return res.status(400).json({ message: "Invalid email or password" });

        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) return res.status(400).json({ message: "Invalid email or password" });

        // Generate Token
        const token = jwt.sign(
            { id: user._id, role: user.role },
            process.env.JWT_SECRET || "fallback_secret_key",
            { expiresIn: '1d' }
        );

        res.json({
            token,
            user: { _id: user._id, name: user.name, email: user.email, role: user.role }
        });
    } catch (err) {
        res.status(500).json({ message: "Server error", error: err.message });
    }
});

// FORGOT PASSWORD ROUTE
router.post('/forgot-password', forgotPassword);

// RESET PASSWORD ROUTE
router.post('/reset-password/:token', resetPassword);

module.exports = router;