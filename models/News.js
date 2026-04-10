// backend/models/News.js
const mongoose = require('mongoose');

// Helper to keep the schema clean
const multiLangString = {
    az: { type: String, required: false, default: '' },
    en: { type: String, required: false, default: '' },
    ru: { type: String, required: false, default: '' }
};

const newsSchema = new mongoose.Schema({
    title: multiLangString,
    description: multiLangString,
    images: [{ type: String }], // Array to support multiple images
    date: { type: Date, default: Date.now },
    author: { type: String, default: 'Admin' },
}, { timestamps: true });

module.exports = mongoose.model('News', newsSchema);
