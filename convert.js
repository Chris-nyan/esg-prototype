/* eslint-disable no-unused-vars */
const fs = require('fs');
const csv = require('csv-parser');
const path = require('path');

const transformCSV = (inputPath, outputPath) => {
    const results = [];

    if (!fs.existsSync(inputPath)) {
        console.error(`Error: Input file not found at ${inputPath}`);
        return;
    }

    const dir = path.dirname(outputPath);
    if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
    }

    fs.createReadStream(inputPath)
        .pipe(csv())
        .on('data', (row) => {
            // Pick up the new group column from your Excel
            const rawGroup = row['Group (New)'];
            const rawCode = row['Standard code'];
            const rawTitle = row['Standard name/Description'] || row['Questions'];
            const rawGuidance = row['Guidance'];

            results.push({
                // Add the group to the JSON object
                group: rawGroup ? rawGroup.trim() : "",
                id: rawCode ? rawCode.trim() : "",
                title: rawTitle ? rawTitle.trim() : "",
                guidance: rawGuidance ? rawGuidance.trim() : ""
            });
        })
        .on('end', () => {
            fs.writeFileSync(outputPath, JSON.stringify(results, null, 2));
            console.log(`Successfully generated: ${outputPath}`);
        });
};

// Paths match your project structure
transformCSV('./data-import/universal.csv', './client/src/data/universal.json');
transformCSV('./data-import/topic.csv', './client/src/data/topic.json');