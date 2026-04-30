const { GoogleGenerativeAI } = require("@google/generative-ai");

// Fetch the API key from .env
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || process.env.API_KEY);

const generateAiContent = async(prompt) => {
    try {
        // 🔥 FIX: Changed from "gemini-1.5-flash" to "gemini-pro" which is universally supported
        const model = genAI.getGenerativeModel({ model: "gemini-pro" });

        const result = await model.generateContent(prompt);
        const response = await result.response;
        return response.text();
    } catch (error) {
        console.error("Gemini API Error:", error);
        throw new Error("Failed to generate AI content");
    }
};

module.exports = { generateAiContent };