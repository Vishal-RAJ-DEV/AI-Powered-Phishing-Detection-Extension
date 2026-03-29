const axios = require('axios');

class GroqService {
    /**
     * Generate a user-friendly AI explanation for a phishing detection result.
     * Called from server.js when a URL is flagged as unsafe.
     *
     * @param {string} url           - The URL that was scanned
     * @param {object} detectionResult - { reason, severity, confidence, source }
     * @returns {string} AI-generated explanation or fallback text
     */
    static async generateExplanation(url, detectionResult) {
        const apiKey = process.env.GROQ_API_KEY;
        if (!apiKey) {
            console.warn('GROQ_API_KEY not configured. Skipping AI explanation.');
            return detectionResult.reason;
        }

        const prompt = `You are a cybersecurity assistant.

Explain in simple terms why this URL is classified as potentially dangerous.

URL: ${url}
Prediction: ${detectionResult.severity} severity threat
Confidence: ${((detectionResult.confidence || 0) * 100).toFixed(1)}%
Reasons: ${detectionResult.reason}

Give a short explanation (max 3 lines) that a normal, non-technical user can understand. Be clear and security-focused. Do NOT use markdown formatting.`;

        try {
            const response = await axios.post(
                'https://api.groq.com/openai/v1/chat/completions',
                {
                    model: 'llama3-70b-8192',
                    messages: [
                        {
                            role: 'system',
                            content: 'You are a concise cybersecurity assistant. Respond only with the explanation, no preamble.'
                        },
                        {
                            role: 'user',
                            content: prompt
                        }
                    ],
                    temperature: 0.3,
                    max_tokens: 150
                },
                {
                    headers: {
                        'Authorization': `Bearer ${apiKey}`,
                        'Content-Type': 'application/json'
                    },
                    timeout: 8000 // 8 second timeout to avoid blocking the response
                }
            );

            const content = response.data?.choices?.[0]?.message?.content;
            if (content) {
                return content.trim();
            }

            console.warn('[GroqService] Empty response from Groq API');
            return detectionResult.reason;
        } catch (error) {
            console.error('[GroqService] Groq API Error:', error.response?.data || error.message);
            // Graceful fallback — never break the UI
            return 'This site appears suspicious based on detected patterns. Exercise caution and avoid entering personal information.';
        }
    }
}

module.exports = GroqService;
