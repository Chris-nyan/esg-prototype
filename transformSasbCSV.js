const fs = require('fs');
const csv = require('csv-parser');
const path = require('path');

const transformSasbCSV = (inputPath, outputPath) => {
    const results = [];

    // --- TOPIC NAME MAPPER ---
    const topicMapper = {};

    if (!fs.existsSync(inputPath)) {
        console.error(`Error: Input file not found at ${inputPath}`);
        return;
    }

    fs.createReadStream(inputPath)
        .pipe(csv())
        .on('data', (row) => {
            const rawTopic = row['Topic'] ? row['Topic'].trim() : "";
            const finalTopicName = topicMapper[rawTopic] || rawTopic;

            const disclosureText = row['Disclosure'] ? row['Disclosure'].trim() : "";
            const questionText = row['Question'] ? row['Question'].trim() : "";

            // 🔥 NEW: Grab the new columns from your updated Excel file
            const topicStandard = row['Topic Standards'] ? row['Topic Standards'].trim() : "";
            const standardName = row['Standard name/Description'] ? row['Standard name/Description'].trim() : "";

            results.push({
                framework: row['Framework'] ? row['Framework'].trim() : "SASB",
                industry: row['Industry'] ? row['Industry'].trim() : "",
                topic: finalTopicName,
                sasbIndustry: row['SASB Industry'] ? row['SASB Industry'].trim() : "Environment",

                // 🔥 NEW FIELDS MAPPED
                topicStandard: topicStandard,
                standardName: standardName,

                standardCode: row['Standard Code'] ? row['Standard Code'].trim() : "",
                id: row['Standard Code'] ? row['Standard Code'].trim() : "",
                disclosure: disclosureText,
                question: questionText,
                subQuestion: row['Sub-question'] ? row['Sub-question'].trim() : "",
                title: disclosureText || questionText || ""
            });
        })
        .on('end', () => {
            fs.writeFileSync(outputPath, JSON.stringify(results, null, 2));
            console.log(`Successfully generated SASB JSON: ${outputPath}`);
        });
};

// Paths match your project structure
transformSasbCSV('./data-import/New_SASB_link.csv', './client/src/data/newsasbTopics.json');