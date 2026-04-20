/* eslint-disable no-unused-vars */
const fs = require('fs');
const csv = require('csv-parser');

const transformSASBTopics = (inputPath, outputPath) => {
    const results = [];
    let currentIndustry = "";

    fs.createReadStream(inputPath)
        .pipe(csv({
            mapHeaders: ({ header }) => header.trim().replace(/^\ufeff/, '')
        }))
        .on('data', (row) => {

            // ✅ Handle Industry (same pattern as your materiality script)
            const industryKey = Object.keys(row).find(
                k => k.toLowerCase() === 'industry'
            );

            const industryValue = row[industryKey];

            if (industryValue && industryValue.trim() !== "") {
                currentIndustry = industryValue.trim();
            }

            // ✅ ONLY use Topic Standards (column B)
            const topic = row['Topic Standards'];

            if (topic && topic.trim() !== "") {
                results.push({
                    industry: currentIndustry,
                    topic: topic.trim()
                });
            }
        })
        .on('end', () => {

            //  remove duplicates (VERY IMPORTANT)
            const unique = Array.from(
                new Map(
                    results.map(item => [`${item.industry}-${item.topic}`, item])
                ).values()
            );

            fs.writeFileSync(outputPath, JSON.stringify(unique, null, 2));
            console.log(` Generated JSON: ${outputPath}`);
        });
};

transformSASBTopics(
    './data-import/sasb.csv',
    './client/src/data/sasbTopics.json'
);