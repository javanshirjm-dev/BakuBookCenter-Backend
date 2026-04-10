const express = require('express');
const router = express.Router();
const { getUsers, updateUser } = require('../controller/userController');
const { protect, admin } = require('../middleware/authMiddleware');

// Route to get all users
// Notice how it goes through 'protect' AND 'admin' before hitting 'getUsers'
router.route('/').get(protect, admin, getUsers);

// Route to update a specific user by ID
router.route('/:id').put(protect, admin, updateUser);

module.exports = router;