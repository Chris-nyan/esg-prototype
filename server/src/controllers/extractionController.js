const axios = require('axios');
const pdf = require('pdf-parse');

// --- Updated schema to include a AI_Analysis field ---
const utilityBillSchema = {
    type: "OBJECT",
    properties: {
        invoiceNumber: { type: "STRING" },
        totalAmountDue: { type: "NUMBER" },
        electricityUsageKwh: { type: "NUMBER" },
        waterUsageCubicMeters: { type: "NUMBER" },
        AI_Analysis: {
            type: "STRING",
            description: "A AI_Analysis explaining why data could not be extracted, if applicable."
        },
    },
};

// --- Helper function for retrying the API call ---
const delay = (ms) => new Promise(resolve => setTimeout(resolve, ms));

const makeApiCallWithRetry = async(apiUrl, payload, retries = 3) => {
    let attempt = 0;
    while (attempt < retries) {
        try {
            const apiResponse = await axios.post(apiUrl, payload);
            return apiResponse; // Success!
        } catch (error) {
            if (error.response && error.response.status === 503 && attempt < retries - 1) {
                const delayTime = Math.pow(2, attempt) * 1000; // 1s, 2s, 4s...
                console.log(`Model is overloaded. Retrying in ${delayTime / 1000} seconds...`);
                await delay(delayTime);
                attempt++;
            } else {
                throw error;
            }
        }
    }
};


exports.extractData = async(req, res) => {
    const { prompt, textContent, template } = req.body;
    let documentText = textContent;

    if (!prompt) {
        return res.status(400).json({ error: 'A prompt is required.' });
    }

    if (req.file) {
        try {
            const data = await pdf(req.file.buffer);
            documentText = data.text;
        } catch (error) {
            return res.status(500).json({ error: 'Failed to parse PDF file.' });
        }
    }

    if (!documentText) {
        return res.status(400).json({ error: 'No text content or file provided.' });
    }

    try {
        // --- THIS IS THE UPDATED PROMPT ---
        // It now instructs the AI to look for related terms.
        const fullPrompt = `
      You are an expert data extraction assistant for ESG reporting.
      Based on the following document text, extract the information requested by the user.
      
      IMPORTANT: The user might ask for a general term. You should look for specific variations of that term in the document. For example, if the user asks for "total amount", you should also look for "grand total", "ending balance", "total due", or "final amount".
      
      User's request: "${prompt}"
      
      Document Text:
      ---
      ${documentText}
      ---
      
      Return the extracted data as a JSON object. If you cannot find the requested data, return a JSON object with a "AI_Analysis" field explaining why.
    `;

        const apiKey = process.env.GEMINI_API_KEY;
        const apiUrl = `https://generativelanguage.googleapis.com/v1/models/gemini-2.5-flash:generateContent?key=${apiKey}`;

        const payload = {
            contents: [{
                parts: [{ "text": fullPrompt }]
            }]
        };

        if (template === 'utility-bill') {
            payload.generationConfig = {
                responseMimeType: "application/json",
                responseSchema: utilityBillSchema,
            };
        }

        const apiResponse = await makeApiCallWithRetry(apiUrl, payload);

        const jsonText = apiResponse.data.candidates[0].content.parts[0].text
            .replace(/```json/g, '')
            .replace(/```/g, '')
            .trim();

        let extractedData;
        try {
            // This will succeed if the AI returns valid JSON
            extractedData = JSON.parse(jsonText);
        } catch (parseError) {
            // If parsing fails, the AI returned plain text.
            // We'll format this text as a AI_Analysis for the user.
            console.log("AI returned plain text, formatting as a AI_Analysis.");
            extractedData = { "***Remarks***": jsonText };
        }

        res.status(200).json(extractedData);
    } catch (error) {
        console.error("AI extraction failed:", error.response ? error.response.data : error.message);
        res.status(500).json({ error: 'Failed to extract data using AI.' });
    }
};