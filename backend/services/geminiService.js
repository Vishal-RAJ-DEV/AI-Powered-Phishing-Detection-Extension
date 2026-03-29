const axios = require('axios');

class GeminiService {
    static async generateExplanation(url, detectionResult) {
        const apiKey = process.env.GEMINI_API_KEY;
        if (!apiKey) {
            console.warn("GEMINI_API_KEY not configured. Skipping AI explanation.");
            return detectionResult.reason;
        }

        const prompt = `
        You are a cybersecurity expert. A user visited the following URL: ${url}
        Our detection engine flagged it as ${detectionResult.severity} severity.
        Detection reason: ${detectionResult.reason}.
        
        Provide a concise, user-friendly explanation (max 2 sentences) on why this site might be dangerous and what the user should do.
        `;

        try {
            const response = await axios.post(
                `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`,
                {
                    contents: [{ parts: [{ text: prompt }] }]
                }
            );

            return response.data.candidates[0].content.parts[0].text.trim();
        } catch (error) {
            console.error('Gemini API Error:', error.response?.data || error.message);
            return detectionResult.reason; // Fallback to raw reason
        }
    }
}

module.exports = GeminiService;
