const fs = require('fs');
const csv = require('csv-parser');
const path = require('path');

const transformSASB = (inputPath, outputPath) => {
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
            // Map the specific SASB columns you provided
            const rawGroup = row['Topic Standards'] || row['Industry'];
            const rawCode = row['Standard code'] || row['Sub Questions'];
            const rawTitle = row['Standard name/Description'] || row['Questions'];
            const rawGuidance = row['Guidance'] || row['Technical Note'] || row['Accounting Metric Note'];

            // Only push rows that actually contain a standard code
            if (rawCode && rawCode.trim() !== "") {
                results.push({
                    group: rawGroup ? rawGroup.trim() : "",
                    id: rawCode.trim(),
                    title: rawTitle ? rawTitle.trim() : rawCode.trim(),
                    guidance: rawGuidance ? rawGuidance.trim() : ""
                });
            }
        })
        .on('end', () => {
            fs.writeFileSync(outputPath, JSON.stringify(results, null, 2));
            console.log(`Successfully generated SASB JSON at: ${outputPath}`);
        });
};

// Run the transformation (Adjust paths to match your project)
transformSASB('./data-import/sasb.csv', './client/src/data/sasb.json');