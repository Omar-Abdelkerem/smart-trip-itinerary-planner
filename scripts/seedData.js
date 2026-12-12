import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { createSeedDataset } from '../src/utils/helpers.js';

const count = Number(process.argv[2]) || 520;
const dataset = createSeedDataset(count);
const outputPath = resolve(process.cwd(), 'public', 'seed-data.json');

writeFileSync(outputPath, JSON.stringify(dataset, null, 2), 'utf8');

console.log(`Generated ${dataset.activities.length} activities across ${dataset.days.length} days.`);
console.log(`Saved to: ${outputPath}`);
console.log('You can also click the "Seed 500+ Cards" button inside the app toolbar.');
