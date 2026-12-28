// Guard against anchors colliding with adjacent text in MDX/TSX source.
// JSX drops a line break between text and an inline tag, so
// "email\n<a>privacy@…</a>" renders as "emailprivacy@…". Only anchors are
// checked because other inline elements may be spaced by CSS by design.
import { readFile, readdir } from 'node:fs/promises';
import { join, relative } from 'node:path';

const root = process.cwd();
const SKIP = new Set(['.git', 'node_modules', '.next', '.source', '.openapi-generated-check']);
const problems = [];

async function collect(dir, out = []) {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) {
      if (SKIP.has(entry.name)) continue;
      await collect(path, out);
    } else if (/\.(mdx|tsx)$/.test(entry.name)) {
      out.push(path);
    }
  }
  return out;
}

for (const file of await collect(root)) {
  const content = await readFile(file, 'utf8');
  for (const pattern of [/[A-Za-z0-9]<a\b/g, /<\/a>[A-Za-z0-9]/g]) {
    for (const match of content.matchAll(pattern)) {
      const index = match.index ?? 0;
      problems.push(
        `${relative(root, file)}: "${content.slice(Math.max(0, index - 30), index + 40).replace(/\s+/g, ' ')}"`,
      );
    }
  }
}

if (problems.length > 0) {
  console.error(`\nSpacing issues (${problems.length}): text touching an anchor`);
  for (const problem of problems) console.error(`  - ${problem}`);
  process.exit(1);
}

console.log('No missing spaces around anchors.');
