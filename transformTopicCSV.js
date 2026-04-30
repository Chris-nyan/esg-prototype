const fs = require('fs');
const csv = require('csv-parser');
const path = require('path');

const transformTopicCSV = (inputPath, outputPath) => {
    const results = [];

    // --- TOPIC NAME MAPPER ---
    // If your Materiality page uses different names than your Technical CSV,
    // list them here: CSV Name -> Materiality JSON Name
    const topicMapper = {
        "Labour Conditions": "Employment Practices",
        // Add others here if they don't match, e.g.:
        // "Climate Change": "Climate Change & GHG Emissions"
    };

    if (!fs.existsSync(inputPath)) {
        console.error(`Error: Input file not found at ${inputPath}`);
        return;
    }

    fs.createReadStream(inputPath)
        .pipe(csv())
        .on('data', (row) => {
            const rawTopic = row['Topic'] ? .trim() || "";
            // Use the mapped name if it exists, otherwise use the original
            const finalTopicName = topicMapper[rawTopic] || rawTopic;

            results.push({
                framework: row['Framework'] ? .trim() || "GRI",
                industry: row['Industry'] ? .trim() || "",
                // CRITICAL: This 'topic' must match the title from materialityTopics.json
                topic: finalTopicName,
                // This is your Standard Code (GRI 401, etc.)
                id: row['Standard Code'] ? .trim() || "",
                disclosure: row['Disclosure'] ? .trim() || "",
                question: row['Question'] ? .trim() || "",
                subQuestion: row['Sub-question'] ? .trim() || "",
                // We use Disclosure/Question as the title for the specific list item UI
                title: row['Disclosure'] ? .trim() || row['Question'] ? .trim() || ""
            });
        })
        .on('end', () => {
            fs.writeFileSync(outputPath, JSON.stringify(results, null, 2));
            console.log(`Successfully generated Topic JSON: ${outputPath}`);
        });
};

// Paths match your project structure
transformTopicCSV('./data-import/new_topic_list.csv', './client/src/data/new_topic.json');