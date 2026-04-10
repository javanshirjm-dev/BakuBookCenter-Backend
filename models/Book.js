// backend/models/Book.js
const mongoose = require('mongoose');

// Helper to keep the schema clean
const multiLangString = {
    az: { type: String, required: false, default: '' },
    en: { type: String, required: false, default: '' },
    ru: { type: String, required: false, default: '' }
};

const bookSchema = new mongoose.Schema({
    name: multiLangString,
    description: {
        az: { type: String },
        en: { type: String },
        ru: { type: String }
    },
    image: { type: String },
    category: multiLangString,
    author: multiLangString,
    publishinghouse: { type: String },
    language: multiLangString, // The language the actual physical book is written in
    pages: { type: Number },
    price: { type: Number, required: true, default: 0 },
    hasDiscount: { type: Boolean, default: false },
    discountedPrice: { type: Number, default: null },
    bestseller: { type: Boolean, default: false },
}, { timestamps: true });

module.exports = mongoose.model('Book', bookSchema);