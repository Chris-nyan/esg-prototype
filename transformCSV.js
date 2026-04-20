/* eslint-disable no-unused-vars */
const fs = require('fs');
const csv = require('csv-parser');

const transformMaterialityTopics = (inputPath, outputPath) => {
    const results = [];
    let currentIndustry = "";

    fs.createReadStream(inputPath)
        .pipe(csv({
            // This helper ensures we strip hidden characters from the headers
            mapHeaders: ({ header }) => header.trim().replace(/^\ufeff/, '')
        }))
        .on('data', (row) => {
            // Find the industry key (case-insensitive check just in case)
            const industryKey = Object.keys(row).find(k => k.toLowerCase() === 'industry');
            const industryValue = row[industryKey];

            // Update industry if a new one is found in the row
            if (industryValue && industryValue.trim() !== "") {
                currentIndustry = industryValue.trim();
            }

            const framework = (row['Framework'] || '').trim().toLowerCase();
            const categories = ["Environmental", "Governance", "Labour", "Economic", "Social"];

            categories.forEach(category => {
                const topic = row[category];
                if (topic && topic.trim() !== "") {
                    results.push({
                        industry: currentIndustry, // Use the "remembered" value
                        framework,
                        category,
                        title: topic.trim()
                    });
                }
            });
        })
        .on('end', () => {
            fs.writeFileSync(outputPath, JSON.stringify(results, null, 2));
            console.log(`Generated JSON: ${outputPath}`);
        });
};

transformMaterialityTopics(
    './data-import/materiality-topics.csv',
    './client/src/data/materialityTopics.json'
);