const mongoose = require('mongoose');

const blacklistSchema = new mongoose.Schema({
    url: { type: String, required: true, unique: true },
    reason: { type: String },
    severity: { type: String, enum: ['HIGH', 'MEDIUM', 'CRITICAL'], default: 'HIGH' },
    dateAdded: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Blacklist', blacklistSchema);
