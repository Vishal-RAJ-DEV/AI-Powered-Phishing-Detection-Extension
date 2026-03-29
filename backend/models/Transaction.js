const mongoose = require('mongoose');

const transactionSchema = new mongoose.Schema({
    userId: { type: String, default: 'anonymous' },
    amount: { type: Number, required: true },
    isForeign: { type: Boolean, default: false },
    timeDiff: { type: Number, required: true },
    safe: { type: Boolean },
    prediction: { type: String },
    confidence: { type: Number },
    reasons: { type: [String] },
    timestamp: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Transaction', transactionSchema);
