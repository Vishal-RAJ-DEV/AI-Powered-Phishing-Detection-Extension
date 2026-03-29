const Blacklist = require('../models/Blacklist');
const axios = require('axios');

// ============================================================
// TRUSTED DOMAINS WHITELIST (Node.js side)
// ============================================================
const TRUSTED_DOMAINS = new Set([
    // Search & productivity
    'google.com', 'google.co.in', 'google.co.uk', 'google.co.jp',
    'youtube.com', 'gmail.com',
    'docs.google.com', 'drive.google.com', 'maps.google.com',

    // Social
    'facebook.com', 'instagram.com', 'twitter.com', 'x.com',
    'linkedin.com', 'reddit.com', 'whatsapp.com', 'pinterest.com',
    'tiktok.com', 'snapchat.com', 'discord.com', 'telegram.org',

    // Dev & tools
    'github.com', 'gitlab.com', 'bitbucket.org',
    'stackoverflow.com', 'stackexchange.com',
    'notion.so', 'figma.com', 'canva.com',
    'vercel.app', 'netlify.app', 'heroku.com', 'replit.com',
    'codepen.io', 'jsfiddle.net', 'codesandbox.io',
    'npmjs.com', 'pypi.org',

    // AI platforms
    'openai.com', 'chatgpt.com', 'claude.ai',
    'gemini.google.com', 'bard.google.com',
    'copilot.microsoft.com', 'huggingface.co',
    'perplexity.ai', 'anthropic.com',

    // E-commerce
    'amazon.com', 'amazon.in', 'amazon.co.uk', 'amazon.co.jp',
    'flipkart.com', 'ebay.com', 'etsy.com',
    'shopify.com', 'walmart.com', 'myntra.com',

    // Finance
    'paypal.com', 'stripe.com', 'razorpay.com',
    'wise.com', 'revolut.com',

    // Enterprise & cloud
    'microsoft.com', 'office.com', 'live.com', 'outlook.com',
    'apple.com', 'icloud.com',
    'zoom.us', 'slack.com', 'teams.microsoft.com',
    'dropbox.com', 'box.com',
    'salesforce.com', 'atlassian.com',
    'aws.amazon.com', 'azure.microsoft.com', 'cloud.google.com',

    // Media & education
    'netflix.com', 'spotify.com', 'twitch.tv',
    'medium.com', 'substack.com',
    'wikipedia.org', 'wikimedia.org',
    'coursera.org', 'udemy.com', 'edx.org', 'khanacademy.org',

    // News
    'bbc.com', 'bbc.co.uk', 'cnn.com', 'nytimes.com',
    'theguardian.com', 'reuters.com',
]);


/**
 * Extract the root domain from a URL.
 * e.g., 'https://www.chatgpt.com/c/69c4e929-...' → 'chatgpt.com'
 *
 * For compound TLDs like .co.uk, this returns 'bbc.co.uk'.
 * For simple TLDs, returns 'chatgpt.com'.
 */
function extractRootDomain(url) {
    try {
        const urlObj = new URL(url.startsWith('http') ? url : `http://${url}`);
        let hostname = urlObj.hostname;

        // Remove www. prefix
        if (hostname.startsWith('www.')) {
            hostname = hostname.slice(4);
        }

        // Handle compound TLDs (.co.uk, .co.in, etc.)
        const compoundTlds = ['.co.uk', '.co.in', '.co.jp', '.com.au', '.com.br', '.org.uk', '.ac.uk'];
        for (const tld of compoundTlds) {
            if (hostname.endsWith(tld)) {
                const parts = hostname.slice(0, -tld.length).split('.');
                return parts[parts.length - 1] + tld;
            }
        }

        // Standard TLD: take last two parts
        const parts = hostname.split('.');
        if (parts.length >= 2) {
            return parts.slice(-2).join('.');
        }
        return hostname;
    } catch {
        return '';
    }
}


/**
 * Check if a URL belongs to a trusted/whitelisted domain.
 */
function isWhitelistedDomain(url) {
    const root = extractRootDomain(url);
    return TRUSTED_DOMAINS.has(root);
}


class DetectionEngine {
    // ─── LAYER 1: WHITELIST CHECK ───
    static checkWhitelist(url) {
        if (isWhitelistedDomain(url)) {
            const root = extractRootDomain(url);
            return {
                safe: true,
                reason: `Trusted domain: ${root}`,
                confidence: 1.0,
                severity: 'NONE',
                source: 'whitelist'
            };
        }
        return null;
    }

    // ─── LAYER 2: BLACKLIST CHECK ───
    static async checkBlacklist(url) {
        const entry = await Blacklist.findOne({ url });
        if (entry) {
            return {
                safe: false,
                reason: entry.reason || 'Found in database blacklist',
                confidence: 0.95,
                severity: entry.severity || 'HIGH',
                source: 'blacklist'
            };
        }
        return null;
    }

    // ─── LAYER 3: RULE ENGINE ───
    static checkRules(url) {
        const suspiciousKeywords = ['login', 'secure', 'bank', 'update', 'verify'];
        let score = 0;
        let reasons = [];

        // Only check keywords in the DOMAIN portion (not path)
        const rootDomain = extractRootDomain(url);

        // Check HTTPS
        if (!url.startsWith('https://')) {
            score += 30;
            reasons.push('Uses insecure HTTP connection');
        }

        // Check keywords IN DOMAIN (more meaningful than in full URL)
        const lowerDomain = rootDomain.toLowerCase();
        let domainKeywordMatches = 0;
        for (const keyword of suspiciousKeywords) {
            if (lowerDomain.includes(keyword)) domainKeywordMatches++;
        }
        if (domainKeywordMatches >= 2) {
            score += 40;
            reasons.push('Domain contains multiple suspicious phishing keywords');
        }

        // Check for IP address as domain
        if (/^(?:\d{1,3}\.){3}\d{1,3}$/.test(rootDomain)) {
            score += 30;
            reasons.push('Uses IP address instead of domain name');
        }

        // Check for @ symbol (URL obfuscation technique)
        if (url.includes('@')) {
            score += 40;
            reasons.push('Contains @ symbol (potential URL obfuscation)');
        }

        // Check for suspicious TLD
        const suspiciousTlds = ['.xyz', '.tk', '.ml', '.ga', '.cf', '.gq', '.top', '.buzz', '.club'];
        if (suspiciousTlds.some(tld => rootDomain.endsWith(tld))) {
            score += 20;
            reasons.push('Uses suspicious top-level domain');
        }

        if (score >= 60) {
            const confidence = Math.min(0.5 + (score / 200), 0.95);
            return {
                safe: false,
                reason: reasons.join('. '),
                confidence,
                severity: 'HIGH',
                source: 'rules'
            };
        }

        return { score, reasons };
    }

    // ─── LAYER 4: ML INFERENCE ───
    static async getMLScore(url) {
        const mlUrl = process.env.ML_API_URL || 'http://localhost:8000';
        try {
            const response = await axios.post(`${mlUrl}/predict`, { url });
            return response.data;
        } catch (error) {
            console.error('ML API Error:', error.message);
            return null;
        }
    }

    // ─── SCORE FUSION: LAYERED ANALYSIS ───
    static async analyzeUrl(url) {
        console.log(`\n🔍 [DetectionEngine] Analyzing: ${url}`);

        // Layer 1: Whitelist — trusted domains skip everything
        const whitelistHit = this.checkWhitelist(url);
        if (whitelistHit) {
            console.log(`✅ [Whitelist] ${extractRootDomain(url)} is trusted`);
            console.log('   Response:', JSON.stringify(whitelistHit));
            return whitelistHit;
        }

        // Layer 2: Blacklist — known phishing sites
        const blacklistHit = await this.checkBlacklist(url);
        if (blacklistHit) {
            console.log(`🚫 [Blacklist] ${url} found in blacklist`);
            console.log('   Response:', JSON.stringify(blacklistHit));
            return blacklistHit;
        }

        // Layer 3: Rule Engine — heuristic checks
        const ruleHit = this.checkRules(url);
        if (ruleHit.safe === false) {
            console.log(`🚫 [Rules] ${url} flagged by rule engine`);
            console.log('   Response:', JSON.stringify(ruleHit));
            return ruleHit;
        }

        // Layer 4: ML Engine — model prediction with dynamic threshold
        const mlHit = await this.getMLScore(url);
        if (mlHit) {
            const isSafe = mlHit.prediction === 'safe';
            let severity = 'HIGH';
            if (isSafe) severity = 'LOW';
            else if (mlHit.prediction === 'suspicious') severity = 'MEDIUM';

            const result = {
                safe: isSafe,
                reason: isSafe
                    ? 'Verified safe by ML analysis'
                    : `ML model flagged suspicious patterns: ${(mlHit.reasons || []).join(', ')}`,
                confidence: mlHit.confidence,
                severity: severity,
                source: mlHit.engine || 'ml',
                debug: mlHit.debug || null
            };
            console.log(`${isSafe ? '✅' : '🚫'} [ML] ${url} → ${mlHit.prediction} (conf: ${mlHit.confidence})`);
            console.log('   Response:', JSON.stringify(result));
            return result;
        }

        // Layer 5: Fallback — no ML service available
        console.log(`⚠️ [Fallback] ML service unavailable for ${url}`);
        return {
            safe: true,
            reason: 'No threats detected (ML service unavailable)',
            confidence: 0.5,
            severity: 'LOW',
            source: 'fallback'
        };
    }

    // ─── TRANSACTION ANALYSIS (unchanged) ───
    static async analyzeTransaction(data) {
        const mlUrl = process.env.ML_API_URL || 'http://localhost:8000';
        try {
            const response = await axios.post(`${mlUrl}/predict-transaction`, {
                amount: data.amount,
                is_foreign: data.is_foreign ? 1 : 0,
                time_diff: data.time_diff
            });
            const result = response.data;
            return {
                safe: result.prediction !== 'fraudulent',
                prediction: result.prediction,
                confidence: result.confidence,
                reasons: result.reasons
            };
        } catch (error) {
            console.error('ML API Error (txn):', error.message);
            const isFraud = data.amount > 1000 && data.is_foreign;
            return {
                safe: !isFraud,
                prediction: isFraud ? 'fraudulent' : 'safe',
                confidence: 0.8,
                reasons: isFraud
                    ? ['Fallback rule: High amount foreign transaction']
                    : ['Fallback rule: Normal transaction']
            };
        }
    }
}

module.exports = DetectionEngine;
