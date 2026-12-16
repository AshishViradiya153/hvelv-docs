import { readFile, readdir, rm, unlink, writeFile } from 'node:fs/promises';
import { join, relative } from 'node:path';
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
  return readFile(join(dir, 'meta.json'), 'utf8')
    .then((value) => JSON.parse(value))
    .catch(() => null);
}

async function childDirectories(dir: string) {
  const entries = await readdir(dir, { withFileTypes: true }).catch(() => []);
  return entries.filter((entry) => entry.isDirectory()).map((entry) => join(dir, entry.name));
}

async function snapshotMeta(dir: string, snapshots: Snapshots = new Map()): Promise<Snapshots> {
  const meta = await readMeta(dir);
  if (meta) snapshots.set(dir, meta);

  for (const child of await childDirectories(dir)) await snapshotMeta(child, snapshots);
  return snapshots;
}

async function restoreMeta(dir: string, snapshots: Snapshots) {
  const original = snapshots.get(dir);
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

const presentation = await snapshotMeta(outputDir);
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

const seenDescriptions = new Set<string>();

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
    const operations = content.match(/operations=\{\[(.*?)\]\}/)?.[1];
    if (!operations) continue;
    const { path: route, method } = JSON.parse(`[${operations}]`)[0];
    const operation = spec.paths?.[route]?.[method];
    const summary: string | undefined = operation?.summary;
    const operationId: string | undefined = operation?.operationId;
    const raw: string = (operation?.description ?? '')
      .replace(/\s+/g, ' ')
      .trim();
    // Stub descriptions ("trashNode.") carry no information; fall back to
    // the operation summary with its route.
    let text =
      raw.length >= 30 && raw !== `${operationId}.`
        ? raw
        : summary
          ? `${summary} (${method.toUpperCase()} ${route}) in the Hvelv API.`
          : raw;
    if (!text) continue;
    const cap = (value: string, limit: number) => {
      if (value.length <= limit) return value;
      const cut = value.slice(0, limit);
      const sentenceEnd = cut.lastIndexOf('. ');
      return sentenceEnd > 60
        ? cut.slice(0, sentenceEnd + 1)
        : `${cut.slice(0, cut.lastIndexOf(' ')).replace(/[\s,;:—-]+$/, '')}.`;
    };
    // Cap first, then prefix repeats with the operation name so each meta
    // description is unique, and track the FINAL text for duplicate
    // detection (prefixing before truncation could re-duplicate).
    text = cap(text, 155);
    if (seenDescriptions.has(text) && summary) {
      text = cap(`${summary}: ${text}`, 165);
    }
    seenDescriptions.add(text);
    const safe = text.replace(/"/g, '\\"');
    await writeFile(
      path,
      content.replace(/^(title:[^\n]*\n)/m, `$1description: "${safe}"\n`),
    );
  }
}

await addDescriptions(outputDir);
console.log = log;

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
      if (!entry.name.endsWith('.mdx')) continue;
      const name = relative(outputDir, location);
      const expected = await readFile(location, 'utf8');
      const actual = await readFile(join(committedDir, name), 'utf8').catch(
        () => null,
      );
      if (actual !== expected) stale.push(name);
    }
  }

  await compare(outputDir);
  await rm(outputDir, { recursive: true, force: true });

  if (stale.length > 0) {
    console.error(
      `Generated API pages are stale. Run: pnpm docs:sync && pnpm docs:generate\n${stale.join('\n')}`,
    );
    process.exit(1);
  }
  console.log('Generated API pages are in sync');
}
