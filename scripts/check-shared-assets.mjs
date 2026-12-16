import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';

// Files kept byte-identical with the marketing repo (hvelv-marketing).
// The manifest hashes are generated from these files; if you change one,
// update the counterpart repo and regenerate shared-assets.json in both.
const PATHS = {
  'design-tokens.css': 'app/design-tokens.css',
  'google-sans-latin-normal.woff2': 'app/fonts/google-sans-latin-normal.woff2',
  'google-sans-latin-italic.woff2': 'app/fonts/google-sans-latin-italic.woff2',
  'favicon.ico': 'public/favicon.ico',
  'favicon.svg': 'public/favicon.svg',
  'favicon-16x16.png': 'public/favicon-16x16.png',
  'favicon-32x32.png': 'public/favicon-32x32.png',
  'apple-touch-icon.png': 'public/apple-touch-icon.png',
  'brand.png': 'public/brand.png',
};

if (process.argv.includes('--update')) {
  const next = {};
  for (const [name, rel] of Object.entries(PATHS)) {
    const buf = await readFile(new URL(`../${rel}`, import.meta.url));
    next[name] = createHash('sha256').update(buf).digest('hex');
  }
  await writeFile(
    new URL('../shared-assets.json', import.meta.url),
    `${JSON.stringify(next, null, 2)}\n`,
  );
  console.log(
    `Updated shared-assets.json (${Object.keys(next).length} files) — copy it to the counterpart repo.`,
  );
  process.exit(0);
}

// The manifest itself is pinned: after an intentional synced asset update
// (--update here + copy manifest across), update this hash in BOTH repos
// in the same change — that is what makes one-sided drift fail loudly.
const EXPECTED_MANIFEST_SHA256 =
  'c14e2cac7961a0d53f377eb282f4fda7b015b8f653a2cef780a6c14b28447398';
const manifestBytes = await readFile(
  new URL('../shared-assets.json', import.meta.url),
);
if (
  createHash('sha256').update(manifestBytes).digest('hex') !==
  EXPECTED_MANIFEST_SHA256
) {
  console.error(
    'shared-assets.json changed — if this is an intentional synced update, update EXPECTED_MANIFEST_SHA256 in both repos (scripts/check-shared-assets.mjs)',
  );
  process.exit(1);
}
const manifest = JSON.parse(manifestBytes.toString('utf8'));

let failed = false;
const names = new Set([...Object.keys(PATHS), ...Object.keys(manifest)]);
for (const name of names) {
  const expected = manifest[name];
  if (!expected) {
    console.error(
      `shared-assets.json is missing ${name} — run --update here and copy the manifest to the counterpart repo`,
    );
    failed = true;
    continue;
  }
  const rel = PATHS[name];
  if (!rel) {
    console.error(`shared-assets.json references unknown asset: ${name}`);
    failed = true;
    continue;
  }
  let actual;
  try {
    const buf = await readFile(new URL(`../${rel}`, import.meta.url));
    actual = createHash('sha256').update(buf).digest('hex');
  } catch {
    console.error(`missing shared asset: ${rel}`);
    failed = true;
    continue;
  }
  if (actual !== expected) {
    console.error(
      `shared asset drift: ${name} (${rel}) — sync with the counterpart repo and regenerate shared-assets.json in both`,
    );
    failed = true;
  }
}

if (failed) process.exit(1);
console.log(
  `Shared assets in sync (${Object.keys(manifest).length} files).`,
);
