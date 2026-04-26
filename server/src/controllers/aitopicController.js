const { GoogleGenerativeAI } = require("@google/generative-ai");
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

exports.getAiSuggestedTopics = async (req, res) => {
    const { framework, industryNames } = req.body;

    try {
        const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });

        const prompt = `
            Act as a Senior ESG Consultant. For the ${industryNames.join(", ")} industry using ${framework}:
            List 8 critical sustainability topics. 
            For each, provide:
            1. title: The topic name.
            2. category: (Environmental, Social, Governance, Economic, or Labour).
            3. cheatSheet: A 1-sentence guide on what evidence/data the company needs to collect for this.

            Return ONLY a raw JSON array: [{"title": "...", "category": "...", "cheatSheet": "..."}]
        `;

        const result = await model.generateContent(prompt);
        const text = result.response.text().replace(/```json|```/g, "").trim();
        const suggestedTopics = JSON.parse(text);

        // Add a temporary ID for the frontend mapping
        const formatted = suggestedTopics.map((topic, index) => ({
            ...topic,
            id: `advice-${index}`
        }));

        res.status(200).json(formatted);
    } catch (error) {
        console.error("AI Error:", error);
        res.status(500).json({ error: "AI failed" });
    }
};

// const { GoogleGenerativeAI } = require("@google/generative-ai");
// const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

// exports.getAiSuggestedTopics = async (req, res) => {
//     const { framework, industryNames, existingTopics } = req.body;

//     try {
//         const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });

//         // Create a super clean numbered list for the AI
//         const listForAi = existingTopics.map(t => `${t.id}: ${t.title}`).join("\n");

//         const prompt = `
//             Act as an ESG expert for the ${industryNames.join(", ")} industry.
            
//             From the list below, pick the 8 most material topics.
//             LIST:
//             ${listForAi}

//             RULES:
//             1. Return ONLY a JSON array of the IDs (e.g., ["db-1", "db-2"]).
//             2. Do NOT change the ID strings.
//             3. No conversational text. No Markdown.
//         `;

//         const result = await model.generateContent(prompt);
//         const response = await result.response;
//         const text = response.text();

//         // Regex to grab only the array [ ... ]
//         const jsonMatch = text.match(/\[\s*".*?"\s*\]/s) || text.match(/\[.*\]/s);
        
//         if (!jsonMatch) throw new Error("Invalid AI format");

//         // Parse and ensure we only have strings
//         let suggestedIds = JSON.parse(jsonMatch[0]);
//         // If the AI returned objects like {id: "..."}, flatten them to strings
//         suggestedIds = suggestedIds.map(item => typeof item === 'object' ? item.id : item);

//         res.status(200).json(suggestedIds);

//     } catch (error) {
//         console.error("Gemini Error:", error);
//         // Fallback to first 6 IDs from the list
//         res.status(200).json(existingTopics.slice(0, 6).map(t => t.id));
//     }
// };