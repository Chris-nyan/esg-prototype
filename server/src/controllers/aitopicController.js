const { GoogleGenerativeAI } = require("@google/generative-ai");
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

exports.getAiSuggestedTopics = async(req, res) => {
    const { framework, industryId } = req.body;

    try {
        // 1. Get Industry Name from DB for the AI prompt
        const industry = await prisma.industry.findUnique({ where: { id: industryId } });

        const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });
        const prompt = `
            Act as an ESG Consultant. For the ${industry.name} industry using the ${framework} framework:
            List 5 critical sustainability topics. 
            For each, provide a 'cheatSheet' explaining exactly what data/documents are needed.
            Return ONLY a JSON array: [{"title": "...", "description": "...", "cheatSheet": "...", "category": "..."}]
        `;

        const result = await model.generateContent(prompt);
        const response = await result.response;
        const suggestedTopics = JSON.parse(response.text().replace(/```json|```/g, ""));

        // 2. Return to frontend so user can "Select"
        res.status(200).json(suggestedTopics);
    } catch (error) {
        res.status(500).json({ error: "AI logic failed", details: error.message });
    }
};