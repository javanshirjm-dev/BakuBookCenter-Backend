const nodemailer = require('nodemailer');

/**
 * Initialize email transporter based on environment
 * For Gmail: Set EMAIL_HOST=smtp.gmail.com, EMAIL_PORT=587, EMAIL_USER, EMAIL_PASS in .env
 * Falls back to console logging if not configured
 */
let transporter = null;

// Create transporter if SMTP credentials are configured
if (process.env.EMAIL_HOST && process.env.EMAIL_USER && process.env.EMAIL_PASS) {
    transporter = nodemailer.createTransport({
        host: process.env.EMAIL_HOST,
        port: process.env.EMAIL_PORT || 587,
        secure: false, // Use STARTTLS (false for port 587, true for port 465)
        auth: {
            user: process.env.EMAIL_USER,
            pass: process.env.EMAIL_PASS
        }
    });

    // Verify connection
    transporter.verify((error, success) => {
        if (error) {
            console.error('❌ SMTP Connection Error:', error.message);
            console.error('   Make sure EMAIL_HOST, EMAIL_USER, EMAIL_PASS are set correctly in .env');
        } else {
            console.log('✅ SMTP Connected successfully - Emails will be sent via ' + process.env.EMAIL_HOST);
        }
    });
}

/**
 * Send password reset email
 * In development (no SMTP): logs the reset URL to console
 * In production (with SMTP): sends actual email via Mailtrap or configured SMTP
 * 
 * @param {string} email - User's email address
 * @param {string} resetToken - Unhashed reset token (32-byte hex string)
 * @returns {Promise<void>}
 */
const sendPasswordResetEmail = async (email, resetToken) => {
    try {
        const resetUrl = `${process.env.FRONTEND_URL || 'http://localhost:3000'}/en/resetpassword/${resetToken}`;

        const mailOptions = {
            from: process.env.EMAIL_FROM || 'noreply@bakubookcenter.com',
            to: email,
            subject: 'Password Reset Request',
            html: `
                <h2>Password Reset Request</h2>
                <p>Hello,</p>
                <p>You requested a password reset for your account. Click the link below to reset your password. This link will expire in 15 minutes.</p>
                <p>
                    <a href="${resetUrl}" style="background-color: #007bff; color: white; padding: 10px 20px; text-decoration: none; border-radius: 4px; display: inline-block;">
                        Reset Password
                    </a>
                </p>
                <p>Or copy and paste this URL in your browser:</p>
                <p>${resetUrl}</p>
                <p>If you did not request this password reset, please ignore this email. Your account remains secure.</p>
                <p>Best regards,<br/>Baku Book Center Team</p>
            `,
            text: `
                Password Reset Request

                Hello,

                You requested a password reset for your account. Use the link below to reset your password. This link will expire in 15 minutes.

                ${resetUrl}

                If you did not request this password reset, please ignore this email. Your account remains secure.

                Best regards,
                Baku Book Center Team
            `
        };

        if (transporter) {
            // Send via configured SMTP (Mailtrap, Gmail, etc.)
            const info = await transporter.sendMail(mailOptions);
            console.log(`\n✅ Password reset email sent to ${email}`);
            console.log(`📧 Message ID: ${info.messageId}`);
            console.log(`\n🔗 RESET LINK FOR TESTING:\n${resetUrl}`);
            console.log(`\n⏰ Link expires in: 15 minutes\n`);
            return info;
        } else {
            // Fallback: log to console if no SMTP configured
            console.log('\n\n========== 🔐 PASSWORD RESET EMAIL (DEV MODE - NO SMTP) ==========');
            console.log(`📧 To: ${email}`);
            console.log(`\n🔗 RESET LINK:\n${resetUrl}`);
            console.log('\n⏰ Link expires in: 15 minutes');
            console.log('\n💡 To enable email sending:');
            console.log('   1. Add EMAIL_HOST, EMAIL_USER, EMAIL_PASS to .env');
            console.log('   2. For Gmail: EMAIL_HOST=smtp.gmail.com, EMAIL_PORT=587');
            console.log('   3. Restart the server');
            console.log('===================================================================\n');
        }
    } catch (error) {
        console.error('❌ Error sending password reset email:', error.message);
        throw new Error('Failed to send reset email: ' + error.message);
    }
};

/**
 * Send contact form email
 * Sends the contact message to admin email
 * 
 * @param {Object} contactData - Contact form data
 * @param {string} contactData.name - Sender's name
 * @param {string} contactData.email - Sender's email
 * @param {string} contactData.subject - Subject line
 * @param {string} contactData.message - Message body
 * @param {string} contactData.topic - Topic/category (e.g., "Order Issue")
 * @returns {Promise<void>}
 */
const sendContactEmail = async (contactData) => {
    try {
        const { name, email, subject, message, topic } = contactData;
        const adminEmail = process.env.CONTACT_EMAIL || process.env.EMAIL_FROM || 'noreply@bakubookcenter.com';

        const mailOptions = {
            from: process.env.EMAIL_FROM || 'noreply@bakubookcenter.com',
            to: adminEmail,
            replyTo: email,
            subject: `[${topic}] ${subject} - from ${name}`,
            html: `
                <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
                    <h2 style="color: #8C4530; border-bottom: 2px solid #D4C4B0; padding-bottom: 10px;">New Contact Form Submission</h2>
                    
                    <div style="background-color: #F8F4EE; padding: 20px; border-radius: 4px; margin: 20px 0;">
                        <p><strong>Name:</strong> ${name}</p>
                        <p><strong>Email:</strong> <a href="mailto:${email}">${email}</a></p>
                        <p><strong>Topic:</strong> ${topic}</p>
                        <p><strong>Subject:</strong> ${subject}</p>
                    </div>

                    <div style="background-color: #FDFCFA; padding: 20px; border-left: 4px solid #BFA580; margin: 20px 0;">
                        <h3 style="color: #1C1814; margin-top: 0;">Message:</h3>
                        <p style="color: #4A3F35; line-height: 1.6; white-space: pre-wrap;">${message}</p>
                    </div>

                    <p style="color: #8C7B6E; font-size: 12px; margin-top: 30px;">
                        <em>This is an automated notification. Reply directly to the sender's email address to respond.</em>
                    </p>
                </div>
            `,
            text: `
                New Contact Form Submission

                Name: ${name}
                Email: ${email}
                Topic: ${topic}
                Subject: ${subject}

                Message:
                ${message}

                ---
                Reply directly to the sender's email address to respond.
            `
        };

        if (transporter) {
            // Send via configured SMTP
            const info = await transporter.sendMail(mailOptions);
            console.log(`\n✅ Contact email received from ${name} (${email})`);
            console.log(`📧 Message ID: ${info.messageId}`);
            console.log(`📋 Topic: ${topic}\n`);
            return info;
        } else {
            // Fallback: log to console if no SMTP configured
            console.log('\n\n========== 📧 CONTACT FORM SUBMISSION (DEV MODE - NO SMTP) ==========');
            console.log(`From: ${name} <${email}>`);
            console.log(`Topic: ${topic}`);
            console.log(`Subject: ${subject}`);
            console.log(`\nMessage:\n${message}`);
            console.log('\n💡 To enable email sending:');
            console.log('   1. Add EMAIL_HOST, EMAIL_USER, EMAIL_PASS to .env');
            console.log('   2. Add CONTACT_EMAIL or use EMAIL_FROM as admin email');
            console.log('   3. Restart the server');
            console.log('===================================================================\n');
        }
    } catch (error) {
        console.error('❌ Error sending contact email:', error.message);
        throw new Error('Failed to send contact email: ' + error.message);
    }
};

module.exports = { sendPasswordResetEmail, sendContactEmail };
