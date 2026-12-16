import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '../content/docs');
const publicDir = path.resolve(here, '../public');

const errors = [];
const warnings = [];
const referencedPages = new Set();
// Descriptions must be unique across the whole corpus, not just per folder.
const seenDescriptions = new Map();
const allMetas = [];
const lucide = await import('lucide-react');

const rel = (file) => path.relative(root, file).split(path.sep).join('/');

function fail(message) {
  errors.push(message);
}

function parseFrontmatter(content) {
  if (!content.startsWith('---\n')) return null;

  const end = content.indexOf('\n---', 4);
  if (end === -1) return null;

  // Collect raw values first so folded continuation lines (indented,
  // space-joined per YAML) measure the same string Fumadocs renders.
  const entries = [];
  let currentKey = null;
  for (const line of content.slice(4, end).split('\n')) {
    const match = line.match(/^([A-Za-z0-9_-]+):\s*(.*)$/);
    if (match && !/^\s/.test(line)) {
      currentKey = match[1];
      entries.push([currentKey, match[2].trim()]);
    } else if (currentKey && /^\s+\S/.test(line)) {
      const idx = entries.length - 1;
      entries[idx][1] = `${entries[idx][1]} ${line.trim()}`.trim();
    }
  }

  const data = {};
  for (const [key, raw] of entries) {
    let value = raw;
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    data[key] = value;
  }

  return data;
}

function validateLocalAssets(file, content) {
  const refs = new Set();

  for (const match of content.matchAll(/\bsrc=["'](\/[^"'#?]+)["']/g)) {
    refs.add(match[1]);
  }

  for (const match of content.matchAll(/!\[[^\]]*\]\((\/[^)\s#?]+)/g)) {
    refs.add(match[1]);
  }

  for (const match of content.matchAll(/<Region\s+flag=["']([a-z]{2})["']/g)) {
    refs.add(`/flags/${match[1]}.svg`);
  }

  for (const ref of refs) {
    const asset = path.join(publicDir, ref.slice(1));
    if (!fs.existsSync(asset)) {
      fail(`Missing local asset "${ref}" referenced by ${rel(file)}`);
    }
  }
}

function readMeta(dir) {
  const file = path.join(dir, 'meta.json');
  if (!fs.existsSync(file)) {
    fail(`Missing meta.json: ${rel(file)}`);
    return null;
  }

  let meta;
  try {
    meta = JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch (error) {
    fail(`Invalid JSON in ${rel(file)}: ${error.message}`);
    return null;
  }

  allMetas.push({ file, dir, meta });
  return meta;
}

function validateMeta(dir, meta, metaFile) {
  if (!Array.isArray(meta.pages)) {
    fail(`meta.json must define a pages array: ${rel(metaFile)}`);
    return;
  }

  if (meta.icon && !(meta.icon in lucide)) {
    fail(`Unknown icon "${meta.icon}" in ${rel(metaFile)}`);
  }

  const seenTitles = new Map();
  const seenIcons = new Map();

  for (const entry of meta.pages) {
    if (entry === '...' || entry === 'z...a') continue;
    if (entry.startsWith('!')) {
      // Hidden folders stay validated but are excluded from navigation.
      const hidden = path.join(dir, entry.slice(1));
      if (fs.existsSync(hidden) && fs.statSync(hidden).isDirectory()) {
        const child = readMeta(hidden);
        if (child && Array.isArray(child.pages)) {
          validateMeta(hidden, child, path.join(hidden, 'meta.json'));
        }
      }
      continue;
    }
    if (entry.startsWith('...')) continue;
    if (entry.startsWith('http') || entry.startsWith('[')) continue;

    const target = path.join(dir, entry);

    if (fs.existsSync(target) && fs.statSync(target).isDirectory()) {
      const child = readMeta(target);
      if (!child) continue;
      if (!Array.isArray(child.pages)) {
        fail(`meta.json must define a pages array: ${rel(path.join(target, 'meta.json'))}`);
      }
      if (child.icon) {
        const duplicate = seenIcons.get(child.icon);
        if (duplicate) {
          fail(`Duplicate sibling icon "${child.icon}" in "${entry}" and "${duplicate}" under ${rel(dir)}`);
        } else {
          seenIcons.set(child.icon, entry);
        }
      }
      validateMeta(target, child, path.join(target, 'meta.json'));
      continue;
    }

    const file = target.endsWith('.mdx') ? target : `${target}.mdx`;
    if (!fs.existsSync(file)) {
      fail(`Listed page does not exist: ${rel(file)} (from ${rel(path.join(dir, 'meta.json'))})`);
      continue;
    }

    referencedPages.add(rel(file));
    const content = fs.readFileSync(file, 'utf8');
    validateLocalAssets(file, content);
    const frontmatter = parseFrontmatter(content);

    if (!frontmatter) {
      fail(`Missing or malformed frontmatter: ${rel(file)}`);
      continue;
    }

    if (!frontmatter.title) fail(`Missing title: ${rel(file)}`);

    const generated = Object.hasOwn(frontmatter, '_openapi');
    if (!frontmatter.description && !generated) {
      fail(`Missing description: ${rel(file)}`);
    }

    const description =
      typeof frontmatter.description === 'string' ? frontmatter.description : '';
    if (description && frontmatter.status !== 'planned') {
      if (!generated && (description.length < 50 || description.length > 165)) {
        fail(
          `Description length ${description.length} outside 50-165: ${rel(file)}`,
        );
      }
      if (
        generated &&
        (description.length < 30 ||
          description.length > 165 ||
          /^[\w]+\.$/.test(description.trim()))
      ) {
        fail(`Stub description on generated page: ${rel(file)}`);
      }
      const normalized = description.trim().toLowerCase();
      const previousDescription = seenDescriptions.get(normalized);
      if (previousDescription) {
        fail(
          `Duplicate description in ${rel(file)}: also in ${previousDescription}`,
        );
      } else {
        seenDescriptions.set(normalized, rel(file));
      }
    }

    if (frontmatter.icon) {
      fail(`Leaf pages must not set an icon; use the section meta instead: ${rel(file)}`);
    }

    if (
      frontmatter.status &&
      frontmatter.status !== 'published' &&
      frontmatter.status !== 'planned'
    ) {
      fail(`Invalid status "${frontmatter.status}" in ${rel(file)}`);
    }

    if (frontmatter.title) {
      const previous = seenTitles.get(frontmatter.title);
      if (previous) {
        fail(`Duplicate title "${frontmatter.title}" in ${rel(dir)}: ${previous} and ${rel(file)}`);
      } else {
        seenTitles.set(frontmatter.title, rel(file));
      }
    }
  }
}

function walk(dir) {
  const metaFile = path.join(dir, 'meta.json');
  const meta = readMeta(dir);
  if (!meta) return;
  validateMeta(dir, meta, metaFile);
}

const rootMetaFile = path.join(root, 'meta.json');
const rootMeta = readMeta(root);

if (rootMeta) {
  if (!Array.isArray(rootMeta.pages)) {
    fail('Root meta.json must define a pages array');
  } else {
    const topLevelIcons = new Map();

    for (const entry of rootMeta.pages) {
      if (entry === '...' || entry === 'z...a') continue;
      if (entry.startsWith('!')) {
        // Hidden top-level sections stay validated but leave the navigation.
        const hidden = path.join(root, entry.slice(1));
        if (fs.existsSync(hidden) && fs.statSync(hidden).isDirectory()) {
          const hiddenMeta = readMeta(hidden);
          if (hiddenMeta && Array.isArray(hiddenMeta.pages)) {
            validateMeta(hidden, hiddenMeta, path.join(hidden, 'meta.json'));
          }
        }
        continue;
      }
      if (entry.startsWith('...')) continue;
      if (entry.startsWith('http') || entry.startsWith('[')) continue;

      const target = path.join(root, entry);
      if (!fs.existsSync(target) || !fs.statSync(target).isDirectory()) {
        fail(`Top-level entry must be a folder with meta.json: ${entry}`);
        continue;
      }

      const meta = readMeta(target);
      if (!meta) continue;
      validateMeta(target, meta, path.join(target, 'meta.json'));

      if (!meta.icon) {
        fail(`Top-level section "${entry}" must define an icon`);
      } else if (topLevelIcons.has(meta.icon)) {
        fail(`Duplicate top-level icon "${meta.icon}" in "${entry}" and "${topLevelIcons.get(meta.icon)}"`);
      } else {
        topLevelIcons.set(meta.icon, entry);
      }
    }
  }
}

// Any page not referenced by a meta.json is invisible and therefore a bug.
const allPages = [];
function collect(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) collect(full);
    else if (entry.name.endsWith('.mdx')) allPages.push(rel(full));
  }
}
collect(root);

for (const page of allPages) {
  if (!referencedPages.has(page)) fail(`Unlisted page (orphan): ${page}`);
}

for (const { file, meta } of allMetas) {
  if (!meta.description) {
    warnings.push(`No description in ${rel(file)}`);
  }
}

const planned = allPages.filter((page) => {
  const frontmatter = parseFrontmatter(
    fs.readFileSync(path.join(root, page), 'utf8'),
  );
  return frontmatter?.status === 'planned';
});
const published = allPages.length - planned.length;

if (warnings.length > 0) {
  console.warn(`\nWarnings (${warnings.length})`);
  for (const warning of warnings) console.warn(`  - ${warning}`);
}

if (errors.length > 0) {
  console.error(`\nDocs check failed with ${errors.length} error(s)`);
  for (const error of errors) console.error(`  - ${error}`);
  process.exit(1);
}

console.log(
  `Docs check passed: ${allPages.length} pages (${published} published, ${planned.length} planned), ${allMetas.length} meta files.`,
);
