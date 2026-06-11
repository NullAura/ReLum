import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { join } from 'node:path';

const blockedPatterns = [
  'RL{demo_flag}',
  'demo_flag',
];

const roots = ['src', 'dist'];
const allowedExtensions = new Set(['.js', '.jsx', '.css', '.html', '.json']);

function getExtension(filePath) {
  const match = filePath.match(/\.[^.]+$/);
  return match ? match[0] : '';
}

async function collectFiles(dir) {
  const entries = await readdir(dir, { withFileTypes: true });
  const files = [];

  for (const entry of entries) {
    const fullPath = join(dir, entry.name);

    if (entry.isDirectory()) {
      files.push(...await collectFiles(fullPath));
    } else if (allowedExtensions.has(getExtension(fullPath))) {
      files.push(fullPath);
    }
  }

  return files;
}

const files = (await Promise.all(roots.map(collectFiles))).flat();
const leaks = [];

for (const file of files) {
  const content = await readFile(file, 'utf8');

  for (const pattern of blockedPatterns) {
    if (content.includes(pattern)) {
      leaks.push({ file, pattern });
    }
  }
}

assert.deepEqual(leaks, [], `Client bundle leaked challenge secrets: ${JSON.stringify(leaks)}`);
console.log('client secret scan passed');
