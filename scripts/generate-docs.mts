import { readFile, readdir, rm, unlink, writeFile } from 'node:fs/promises';
import { join, normalize, relative } from 'node:path';
import { generateFiles } from 'fumadocs-openapi';
import { openapi } from '../lib/openapi.ts';

const checkOnly = process.argv.includes('--check');
const committedDir = './content/docs/api-reference';
const outputDir = checkOnly ? './.openapi-generated-check' : committedDir;
if (checkOnly) await rm(outputDir, { recursive: true, force: true });
const PRESENTATION_KEYS = ['title', 'icon', 'description'] as const;
type Meta = Record<string, unknown>;
type Snapshots = Map<string, Meta>;

async function readMeta(dir: string): Promise<Meta | null> {
  try {
    return JSON.parse(await readFile(join(dir, 'meta.json'), 'utf8'));
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return null;
    throw error;
  }
}

/** Read the operation selector from a generated page. */
function parseOperation(content: string, location: string): { path: string; method: string } {
  const operations = content.match(/operations=\{\[([\s\S]*?)\]\}/)?.[1];
  if (!operations) {
    throw new Error(`${location}: cannot find the operations selector`);
  }
  try {
    return JSON.parse(`[${operations}]`)[0];
  } catch {
    throw new Error(`${location}: cannot parse the operations selector`);
  }
}

async function childDirectories(dir: string) {
  const entries = await readdir(dir, { withFileTypes: true }).catch(() => []);
  return entries.filter((entry) => entry.isDirectory()).map((entry) => join(dir, entry.name));
}

async function snapshotMeta(dir: string, snapshots: Snapshots = new Map()): Promise<Snapshots> {
  const meta = await readMeta(dir);
  if (meta) snapshots.set(normalize(dir), meta);

  for (const child of await childDirectories(dir)) await snapshotMeta(child, snapshots);
  return snapshots;
}

async function restoreMeta(dir: string, snapshots: Snapshots) {
  // In check mode snapshots are keyed by committed paths, while dir walks the
  // temporary output tree; map back to the committed location.
  const key = normalize(checkOnly ? join(committedDir, relative(outputDir, dir)) : dir);
  const original = snapshots.get(key);
  const generated = await readMeta(dir);
  if (original && generated) {
    const restored: Meta = {};
    for (const key of Object.keys(original)) {
      if (PRESENTATION_KEYS.includes(key as (typeof PRESENTATION_KEYS)[number])) {
        restored[key] = original[key];
      } else if (key in generated) {
        restored[key] = generated[key];
      }
    }
    for (const key of Object.keys(generated)) {
      if (!(key in restored)) restored[key] = generated[key];
    }
    await writeFile(join(dir, 'meta.json'), `${JSON.stringify(restored, null, 2)}\n`);
  }

  for (const child of await childDirectories(dir)) await restoreMeta(child, snapshots);
}

async function pruneUnlisted(dir: string) {
  const entries = await readdir(dir, { withFileTypes: true });
  const meta = await readMeta(dir);

  if (meta && Array.isArray(meta.pages)) {
    const listed = new Set<string>(meta.pages);
    for (const entry of entries) {
      if (!entry.isFile() || !entry.name.endsWith('.mdx')) continue;
      if (listed.has(entry.name.slice(0, -'.mdx'.length))) continue;
      const content = await readFile(join(dir, entry.name), 'utf8').catch(() => '');
      if (!content.includes('_openapi:')) continue;
      await unlink(join(dir, entry.name));
    }
  }

  for (const entry of entries) {
    if (entry.isDirectory()) await pruneUnlisted(join(dir, entry.name));
  }
}

// In check mode the output directory starts empty, so the committed meta files
// are the source of the presentation overrides (title, icon, description).
const presentation = await snapshotMeta(checkOnly ? committedDir : outputDir);
const log = console.log;
if (checkOnly) console.log = () => {};

await generateFiles({
  input: openapi,
  output: outputDir,
  per: 'operation',
  groupBy: 'tag',
  includeDescription: true,
  meta: true,
  addGeneratedComment: true,
});

const spec = JSON.parse(await readFile('./openapi.json', 'utf8'));

async function addDescriptions(dir: string) {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) {
      await addDescriptions(path);
      continue;
    }
    if (!entry.name.endsWith('.mdx')) continue;
    const content = await readFile(path, 'utf8');
    if (!content.includes('_openapi:') || /^description:/m.test(content)) continue;
    const { path: route, method } = parseOperation(content, path);
    const description: string | undefined = spec.paths?.[route]?.[method]?.description;
    if (!description) continue;
    const safe = JSON.stringify(description.replace(/\s+/g, ' ').trim());
    await writeFile(path, content.replace(/^(title:[^\n]*\n)/m, `$1description: ${safe}\n`));
  }
}

await addDescriptions(outputDir);
console.log = log;

/** Surface the endpoint's permission rule on its generated page. */
async function addAccessNotes(dir: string) {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const location = join(dir, entry.name);
    if (entry.isDirectory()) {
      await addAccessNotes(location);
      continue;
    }
    if (!entry.name.endsWith('.mdx')) continue;
    const content = await readFile(location, 'utf8');
    if (!content.includes('_openapi:')) continue;
    if (content.includes('title="Access"')) continue;
    const { path: route, method } = parseOperation(content, location);
    const operation = spec.paths?.[route]?.[method];
    if (!operation) continue;

    const required = operation['x-required-permissions'];
    const all: string[] = Array.isArray(required?.all)
      ? required.all.filter((key: unknown): key is string => typeof key === 'string')
      : [];
    const any: string[] = Array.isArray(required?.any)
      ? required.any.filter((key: unknown): key is string => typeof key === 'string')
      : [];
    const parts: string[] = [];
    if (all.length > 0) {
      parts.push(
        `Requires the ${all.map((key) => `\`${key}\``).join(', ')} permission${all.length > 1 ? 's' : ''}.`,
      );
    } else if (any.length > 0) {
      parts.push(`Requires one of the ${any.map((key) => `\`${key}\``).join(', ')} permissions.`);
    }
    if (operation['x-auth'] === 'session') {
      parts.push('Dashboard session only; a Bearer API key cannot call this route.');
    }
    if (parts.length === 0) continue;

    const callout = `      <Callout type="note" title="Access">\n        ${parts.join(' ')}\n      </Callout>\n`;
    const withComponent = content.replace(
      'const { OpenAPIPage } = props.components ?? {};',
      'const { OpenAPIPage, Callout } = props.components ?? {};',
    );
    if (withComponent === content) continue;
    const withCallout = withComponent.replace(
      '      {props.children}\n',
      `      {props.children}\n${callout}`,
    );
    if (withCallout === withComponent) continue;
    await writeFile(location, withCallout);
  }
}

await addAccessNotes(outputDir);

const metaPath = join(outputDir, 'meta.json');
const meta = JSON.parse(await readFile(metaPath, 'utf8'));
if (!meta.pages.includes('index')) {
  meta.pages.unshift('index');
  await writeFile(metaPath, `${JSON.stringify(meta, null, 2)}\n`);
}

await restoreMeta(outputDir, presentation);

const restoredMeta = JSON.parse(await readFile(metaPath, 'utf8'));
if (!restoredMeta.pages.includes('guides')) {
  const index = restoredMeta.pages.indexOf('index');
  restoredMeta.pages.splice(index >= 0 ? index + 1 : 0, 0, 'guides');
  await writeFile(metaPath, `${JSON.stringify(restoredMeta, null, 2)}\n`);
}

await pruneUnlisted(outputDir);

if (checkOnly) {
  const stale: string[] = [];

  async function compare(dir: string) {
    for (const entry of await readdir(dir, { withFileTypes: true })) {
      const location = join(dir, entry.name);
      if (entry.isDirectory()) {
        await compare(location);
        continue;
      }
      if (!entry.name.endsWith('.mdx') && entry.name !== 'meta.json') continue;
      const name = relative(outputDir, location);
      const expected = await readFile(location, 'utf8');
      const actual = await readFile(join(committedDir, name), 'utf8').catch(() => null);
      if (actual !== expected) stale.push(name);
    }
  }

  await compare(outputDir);

  // Generated pages that no longer exist in the spec are pruned from the
  // output, but a stale copy can survive in the committed tree.
  async function compareRemoved(dir: string) {
    const entries = await readdir(join(committedDir, dir), { withFileTypes: true }).catch(() => []);
    for (const entry of entries) {
      const name = join(dir, entry.name);
      if (entry.isDirectory()) {
        if (name === 'guides') continue;
        await compareRemoved(name);
        continue;
      }
      if (!entry.name.endsWith('.mdx')) continue;
      const committed = await readFile(join(committedDir, name), 'utf8');
      if (!committed.includes('_openapi:')) continue;
      const generated = await readFile(join(outputDir, name), 'utf8').catch(() => null);
      if (generated === null) stale.push(name);
    }
  }

  await compareRemoved('.');

  await rm(outputDir, { recursive: true, force: true });

  if (stale.length > 0) {
    console.error(
      `Generated API pages are stale. Run: pnpm docs:sync && pnpm docs:generate\n${stale.join('\n')}`,
    );
    process.exit(1);
  }
  console.log('Generated API pages are in sync');
}
