const crypto = require('crypto');
const User = require('../models/User');
const { sendPasswordResetEmail } = require('../utils/mailer');

/**
 * Forgot Password Controller
 * POST /api/auth/forgot-password
 * 
 * Anti-enumeration: Returns 200 OK regardless of whether the email exists
 * to prevent user enumeration attacks.
 */
const forgotPassword = async (req, res) => {
    try {
        const { email } = req.body;

        // Validate input
        if (!email || typeof email !== 'string') {
            return res.status(400).json({
                success: false,
                message: 'Email is required and must be a valid string'
            });
        }

        // Normalize email (trim and lowercase)
        const normalizedEmail = email.trim().toLowerCase();

        // Look up user by email - use findOne instead of find for single result
        const user = await User.findOne({ email: normalizedEmail });

        /**
         * SECURITY: Anti-enumeration protection
         * Return generic success message whether user exists or not.
         * This prevents attackers from discovering which emails are registered.
         */
        if (!user) {
            return res.status(200).json({
                success: true,
                message: 'If an account with that email exists, a password reset link has been sent to your email'
            });
        }

        // Generate a secure random 32-byte (256-bit) hex token
        // 32 bytes = 256 bits of entropy, sufficient for cryptographic use
        const resetToken = crypto.randomBytes(32).toString('hex');

        // Hash the token using SHA256 and store only the hash
        // This ensures that if the database is compromised, tokens remain secure
        const hashedToken = crypto
            .createHash('sha256')
            .update(resetToken)
            .digest('hex');

        // Set token expiration to exactly 15 minutes from now
        const expirationTime = new Date();
        expirationTime.setMinutes(expirationTime.getMinutes() + 15);

        // Update user document with hashed token and expiration
        user.passwordResetToken = hashedToken;
        user.passwordResetExpires = expirationTime;

        // Save user document - will NOT trigger password hashing bcrypt hook
        // because we're not modifying the password field
        await user.save({ validateBeforeSave: true });

        try {
            // Send email with UNHASHED token (user needs the plain token for the reset URL)
            await sendPasswordResetEmail(normalizedEmail, resetToken);

            return res.status(200).json({
                success: true,
                message: 'If an account with that email exists, a password reset link has been sent to your email'
            });
        } catch (emailError) {
            /**
             * If email fails to send, clear the reset token from database
             * to prevent orphaned tokens that could be exploited
             */
            user.passwordResetToken = undefined;
            user.passwordResetExpires = undefined;
            await user.save();

            console.error('Email sending failed:', emailError);
            return res.status(500).json({
                success: false,
                message: 'Failed to send password reset email. Please try again later.'
            });
        }
    } catch (error) {
        console.error('Forgot password error:', error);
        return res.status(500).json({
            success: false,
            message: 'An error occurred. Please try again later.'
        });
    }
};

module.exports = { forgotPassword };
