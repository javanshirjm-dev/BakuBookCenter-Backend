const mongoose = require('mongoose');

const orderSchema = new mongoose.Schema({
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    books: [{
        bookId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Book'
        },
        name: mongoose.Schema.Types.Mixed,
        price: Number,
        quantity: Number,
        image: String
    }],
    totalPrice: {
        type: Number,
        required: true
    },
    customerInfo: {
        name: String,
        email: String,
        phone: String,
        recipientName: String,
        recipientPhone: String
    },
    deliveryAddress: {
        street: String,
        city: String,
        postalCode: String,
        country: String,
        latitude: Number,
        longitude: Number
    },
    paymentInfo: {
        method: {
            type: String,
            default: 'card'
        },
        transactionId: String,
        processedAt: Date,
        lastFourDigits: String
    },
    status: {
        type: String,
        enum: ['pending', 'processing', 'shipped', 'delivered', 'cancelled'],
        default: 'pending'
    },
    createdAt: {
        type: Date,
        default: Date.now
    },
    updatedAt: {
        type: Date,
        default: Date.now
    }
});

module.exports = mongoose.model('Order', orderSchema);
