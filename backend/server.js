require('dotenv').config(); // Looks in local ./backend/.env during dev. Under Docker, docker-compose explicitly injects these natively!
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const axios = require('axios');
const rateLimit = require('express-rate-limit');
const morgan = require('morgan');
const DetectionEngine = require('./services/detectionEngine');
const Transaction = require('./models/Transaction');

const app = express();
app.use(cors());
app.use(express.json());

// Rate Limiting
const limiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 100 // limit each IP to 100 requests per windowMs
});
app.use(limiter);
app.use(morgan('combined')); // Structured logging

// Connect to MongoDB
mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/phishing_db', {
    useNewUrlParser: true,
    useUnifiedTopology: true
})
    .then(() => console.log('MongoDB connected'))
    .catch(err => console.error('MongoDB connection error:', err));

// MongoDB Schema Setup
const logSchema = new mongoose.Schema({
    url: String,
    prediction: String,
    confidence: Number,
    timestamp: Date
});
const LogEntry = mongoose.model('Log', logSchema);

// Endpoint called by Extension — returns detection result immediately (no AI wait)
const GroqService = require('./services/groqService');

app.post('/check-url', async (req, res) => {
    const { url } = req.body;
    if (!url || typeof url !== 'string') {
        return res.status(400).json({ error: "Invalid or missing 'url' parameter" });
    }
    try {
        const result = await DetectionEngine.analyzeUrl(url);

        console.log(`[Server] Final response for ${url}:`, JSON.stringify(result));

        // Save log into database
        await LogEntry.create({ url, ...result, timestamp: new Date() });

        res.json(result);
    } catch (error) {
        console.error("Failed to analyze URL", error.message);
        res.status(500).json({ error: "Analysis Service Error" });
    }
});

// Separate endpoint for AI explanation — called async by the extension
app.post('/explain', async (req, res) => {
    const { url, severity, confidence, reason } = req.body;
    if (!url) {
        return res.status(400).json({ error: "Missing 'url' parameter" });
    }
    try {
        const explanation = await GroqService.generateExplanation(url, {
            severity: severity || 'HIGH',
            confidence: confidence || 0,
            reason: reason || 'Suspicious patterns detected'
        });
        res.json({ explanation });
    } catch (error) {
        console.error('[/explain] Failed:', error.message);
        res.json({
            explanation: 'This site appears suspicious based on detected patterns. Exercise caution.'
        });
    }
});

app.post('/check-transaction', async (req, res) => {
    const { amount, is_foreign, time_diff } = req.body;
    if (amount == null || time_diff == null) {
        return res.status(400).json({ error: "Missing required transaction fields" });
    }
    
    try {
        const result = await DetectionEngine.analyzeTransaction(req.body);
        
        await Transaction.create({
            amount,
            isForeign: is_foreign,
            timeDiff: time_diff,
            ...result,
            timestamp: new Date()
        });

        res.json(result);
    } catch (error) {
        console.error("Failed to analyze transaction", error.message);
        res.status(500).json({ error: "Transaction Analysis Error" });
    }
});

// Run server
const PORT = process.env.PORT || 3001;
app.listen(PORT, () => {
    console.log(`Backend API running on http://localhost:${PORT}`);
});
