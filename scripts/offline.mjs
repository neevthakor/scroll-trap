import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';

// Build a versioned offline copy of this specific production bundle.
const files = ['index.html', 'desk.webp', ...readdirSync('dist/assets').sort().map(f => 'assets/' + f)];
const worker = readFileSync('scripts/worker.js', 'utf8');
const revision = createHash('sha256').update(worker);
for (const file of files) revision.update(file).update(readFileSync('dist/' + file));
const name = 'scroll-trap-' + revision.digest('hex').slice(0, 16);
writeFileSync('dist/sw.js', `const version = '${name}';\nconst files = ${JSON.stringify(files)};\n` + worker);
