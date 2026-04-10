const crypto = require('crypto');
const User = require('../models/User');

/**
 * Reset Password Controller
 * POST /api/auth/reset-password/:token
 * 
 * Validates the reset token and updates the user's password.
 */
const resetPassword = async (req, res) => {
    try {
        const { token } = req.params;
        const { password, confirmPassword } = req.body;

        // Validate input
        if (!token || typeof token !== 'string') {
            return res.status(400).json({
                success: false,
                message: 'Invalid reset token'
            });
        }

        if (!password || !confirmPassword) {
            return res.status(400).json({
                success: false,
                message: 'Password and confirm password are required'
            });
        }

        if (password !== confirmPassword) {
            return res.status(400).json({
                success: false,
                message: 'Password and confirm password do not match'
            });
        }

        // Validate password strength (minimum 8 characters)
        if (password.length < 8) {
            return res.status(400).json({
                success: false,
                message: 'Password must be at least 8 characters long'
            });
        }

        // Hash the provided token to compare against stored hash
        // The token comes from URL, we must hash it the same way we hashed it during forgot-password
        const hashedToken = crypto
            .createHash('sha256')
            .update(token)
            .digest('hex');

        // Find user by hashed token
        const user = await User.findOne({
            passwordResetToken: hashedToken
        });

        if (!user) {
            return res.status(400).json({
                success: false,
                message: 'Invalid or expired reset token'
            });
        }

        /**
         * CRITICAL: Check token expiration
         * The passwordResetExpires must be strictly greater than current time
         * .getTime() converts Date to milliseconds for accurate comparison
         */
        if (user.passwordResetExpires.getTime() <= Date.now()) {
            // Clear expired token from database
            user.passwordResetToken = undefined;
            user.passwordResetExpires = undefined;
            await user.save();

            return res.status(400).json({
                success: false,
                message: 'Reset token has expired. Please request a new password reset.'
            });
        }

        // Update password - this WILL trigger the bcrypt hashing .pre('save') hook
        // because we're modifying the 'password' field
        user.password = password;

        // Clear the reset token and expiration fields
        user.passwordResetToken = undefined;
        user.passwordResetExpires = undefined;

        // Save will trigger the password hashing middleware
        await user.save();

        return res.status(200).json({
            success: true,
            message: 'Password has been reset successfully. Please log in with your new password.'
        });
    } catch (error) {
        console.error('Reset password error:', error);
        return res.status(500).json({
            success: false,
            message: 'An error occurred while resetting your password. Please try again.'
        });
    }
};

module.exports = { resetPassword };
