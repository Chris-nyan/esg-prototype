const { GoogleGenerativeAI } = require("@google/generative-ai");

// Initialize the official Gemini SDK
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

exports.handleChat = async(req, res) => {
    const { history, userMessage } = req.body;

    if (!userMessage) {
        return res.status(400).json({ error: "Message is required" });
    }

    try {
        // 1. Format the conversation history
        const previousContext = history && history.length > 0 ?
            history
            .filter(msg => msg.text !== userMessage)
            .map(msg => `${msg.role === 'user' ? 'User' : 'Assistant'}: ${msg.text}`)
            .join('\n') :
            "No previous history.";

        // 2. Build the System Prompt
        const prompt = `
            You are the friendly and expert AI Support Assistant for the 'RecyGlo ESG Intel Platform'.
            
            Platform Guide:
            - To start a report, users should navigate to the Materiality Assessment page.
            - To check survey status, users should check the Active Reports table on the Dashboard.
            - To extract data from PDFs, users should use the 'Data Extraction' tool.
            
            General Knowledge: You are an expert in ESG, GRI, and SASB frameworks.
            Keep your answers concise, formatted in markdown, and helpful.

            Conversation History:
            ${previousContext}
            
            User's message: "${userMessage}"
            
            Response:
        `;

        // 3. Call Gemini using the official SDK
        const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });
        const result = await model.generateContent(prompt);
        const botReply = result.response.text();

        // 4. Send the reply back to the frontend
        res.status(200).json({ reply: botReply });
    } catch (error) {
        console.error("Chat Error:", error);
        res.status(500).json({ error: "Chatbot failed to respond." });
    }
};