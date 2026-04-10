// backend/utils/emailService.js
const nodemailer = require('nodemailer');

// Configure your email service here
// For development, you can use services like Mailtrap or Gmail
const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
        user: process.env.EMAIL_USER || 'your-email@gmail.com',
        pass: process.env.EMAIL_PASSWORD || 'your-app-password'
    }
});

const sendOrderConfirmationEmail = async (email, orderDetails) => {
    try {
        const booksList = orderDetails.books
            .map(book => `- ${book.name} x${book.quantity} = $${(book.price * book.quantity).toFixed(2)}`)
            .join('\n');

        const mailOptions = {
            from: process.env.EMAIL_USER || 'noreply@bakubookcenter.com',
            to: email,
            subject: `Order Confirmation - Order #${orderDetails._id}`,
            html: `
                <h2>Order Confirmation</h2>
                <p>Thank you for your order! Here are your order details:</p>
                
                <h3>Order ID: ${orderDetails._id}</h3>
                <p><strong>Status:</strong> ${orderDetails.status}</p>
                <p><strong>Order Date:</strong> ${new Date(orderDetails.createdAt).toLocaleDateString()}</p>
                
                <h3>Items Ordered:</h3>
                <pre>${booksList}</pre>
                
                <h3>Total Price: $${orderDetails.totalPrice.toFixed(2)}</h3>
                
                <h3>Delivery Address:</h3>
                <p>
                    ${orderDetails.deliveryAddress.street}<br/>
                    ${orderDetails.deliveryAddress.city}, ${orderDetails.deliveryAddress.postalCode}<br/>
                    ${orderDetails.deliveryAddress.country}
                </p>
                
                <h3>Recipient Information:</h3>
                <p>
                    <strong>Name:</strong> ${orderDetails.customerInfo.recipientName || orderDetails.customerInfo.name}<br/>
                    <strong>Phone:</strong> ${orderDetails.customerInfo.recipientPhone || orderDetails.customerInfo.phone}
                </p>
                
                <p>You can track your order status in your account dashboard.</p>
                <p>If you have any questions, please contact us.</p>
                
                <hr/>
                <p style="color: #888; font-size: 12px;">
                    This is an automated email. Please do not reply to this email.
                </p>
            `
        };

        await transporter.sendMail(mailOptions);
        console.log(`Order confirmation email sent to ${email}`);
        return true;
    } catch (error) {
        console.error('Error sending order confirmation email:', error);
        return false;
    }
};

const sendOrderStatusUpdateEmail = async (email, orderDetails, newStatus) => {
    try {
        const statusMessages = {
            'confirmed': 'Your order has been confirmed!',
            'processing': 'Your order is being processed.',
            'shipped': 'Your order has been shipped!',
            'on-the-road': 'Your order is on the way!',
            'delivered': 'Your order has been delivered!',
            'cancelled': 'Your order has been cancelled.'
        };

        const mailOptions = {
            from: process.env.EMAIL_USER || 'noreply@bakubookcenter.com',
            to: email,
            subject: `Order Status Update - Order #${orderDetails._id}`,
            html: `
                <h2>Order Status Updated</h2>
                <p>${statusMessages[newStatus]}</p>
                
                <h3>Order ID: ${orderDetails._id}</h3>
                <p><strong>New Status:</strong> ${newStatus.toUpperCase()}</p>
                <p><strong>Updated At:</strong> ${new Date().toLocaleDateString()}</p>
                
                <h3>Delivery Address:</h3>
                <p>
                    ${orderDetails.deliveryAddress.street}<br/>
                    ${orderDetails.deliveryAddress.city}, ${orderDetails.deliveryAddress.postalCode}<br/>
                    ${orderDetails.deliveryAddress.country}
                </p>
                
                <p>You can view more details in your account dashboard.</p>
                
                <hr/>
                <p style="color: #888; font-size: 12px;">
                    This is an automated email. Please do not reply to this email.
                </p>
            `
        };

        await transporter.sendMail(mailOptions);
        console.log(`Order status update email sent to ${email}`);
        return true;
    } catch (error) {
        console.error('Error sending order status update email:', error);
        return false;
    }
};

module.exports = {
    sendOrderConfirmationEmail,
    sendOrderStatusUpdateEmail
};
