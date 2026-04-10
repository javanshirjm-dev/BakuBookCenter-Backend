// backend/models/User.js
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    password: { type: String, required: true },
    role: { type: String, default: 'user' },
    passwordResetToken: { type: String, default: undefined },
    passwordResetExpires: { type: Date, default: undefined }
});

// Hash password before saving
userSchema.pre('save', async function () {
    // If password isn't modified, just return out of the function
    if (!this.isModified('password')) return;

    // Hash the password
    const salt = await bcrypt.genSalt(10);
    this.password = await bcrypt.hash(this.password, salt);
});
module.exports = mongoose.model('User', userSchema);