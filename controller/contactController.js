const { sendContactEmail } = require('../utils/mailer');

/**
 * Contact Form Controller
 * POST /api/contact
 * 
 * Handles contact form submissions and sends emails
 */
const submitContact = async (req, res) => {
    try {
        const { name, email, subject, message, topic } = req.body;

        // Validate all required fields
        if (!name || !email || !subject || !message) {
            return res.status(400).json({
                success: false,
                message: 'All fields (name, email, subject, message) are required'
            });
        }

        // Validate email format
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(email)) {
            return res.status(400).json({
                success: false,
                message: 'Please provide a valid email address'
            });
        }

        // Validate message length
        if (message.length < 10) {
            return res.status(400).json({
                success: false,
                message: 'Message must be at least 10 characters long'
            });
        }

        // Send the contact email to admin
        try {
            await sendContactEmail({
                name: name.trim(),
                email: email.trim().toLowerCase(),
                subject: subject.trim(),
                message: message.trim(),
                topic: topic || 'General Enquiry'
            });

            return res.status(200).json({
                success: true,
                message: 'Thank you for your message! We will get back to you within one business day.'
            });
        } catch (emailError) {
            console.error('Email sending failed:', emailError);
            return res.status(500).json({
                success: false,
                message: 'Failed to send your message. Please try again later.'
            });
        }
    } catch (error) {
        console.error('Contact form error:', error);
        return res.status(500).json({
            success: false,
            message: 'An error occurred. Please try again later.'
        });
    }
};

module.exports = { submitContact };
