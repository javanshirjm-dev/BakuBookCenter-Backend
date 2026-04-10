const express = require('express');
const router = express.Router();
const { getUsers, updateUser } = require('../controller/userController');
const { protect, admin } = require('../middleware/authMiddleware');

router.route('/').get(protect, admin, getUsers);

router.route('/:id').put(protect, admin, updateUser);

module.exports = router;