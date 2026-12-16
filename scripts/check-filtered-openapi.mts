import { readFile } from 'node:fs/promises';

import { getFilteredDocument } from '../lib/openapi-document.ts';

/**
 * Regression gate for lib/openapi-document.ts: for every operation in
 * openapi.json, the filtered document must exist, every internal ref in
 * it must resolve to an included component, and path-item sibling keys
 * (parameters/servers/...) must be preserved. Run in docs:check so a
 * spec sync that defeats the filter fails CI instead of silently
 * dropping parameters/schemas (or silently falling back to the 2 MB
 * full-spec preload on every page).
 */

const spec = JSON.parse(await readFile('./openapi.json', 'utf8')) as any;
const HTTP_METHODS = new Set([
  'get',
  'put',
  'post',
  'delete',
  'options',
  'head',
  'patch',
  'trace',
]);

function collectRefs(node: unknown, refs: Set<string>): void {
  if (typeof node === 'string') {
    if (node.startsWith('#/')) refs.add(node);
    return;
  }
  if (Array.isArray(node)) {
    for (const item of node) collectRefs(item, refs);
    return;
  }
  if (node && typeof node === 'object') {
    for (const value of Object.values(node)) collectRefs(value, refs);
  }
}

let failures = 0;
let checked = 0;

for (const [path, pathItem] of Object.entries<any>(spec.paths ?? {})) {
  for (const [method, operation] of Object.entries<any>(pathItem ?? {})) {
    if (!HTTP_METHODS.has(method.toLowerCase())) continue;
    if (!operation || typeof operation !== 'object' || !('operationId' in operation)) {
      continue;
    }
    checked += 1;
    const doc = await getFilteredDocument(path, method);
    if (!doc) {
      console.error(`no filtered document for ${method.toUpperCase()} ${path}`);
      failures += 1;
      continue;
    }

    const refs = new Set<string>();
    collectRefs(doc, refs);
    for (const ref of refs) {
      if (!ref.startsWith('#/components/')) {
        console.error(
          `non-component ref ${ref} left in filtered doc for ${method.toUpperCase()} ${path} (filter must fall back instead)`,
        );
        failures += 1;
        continue;
      }
      const parts = ref
        .split('/')
        .map((segment) => segment.replace(/~1/g, '/').replace(/~0/g, '~'));
      const target = (doc.components as any)?.[parts[2]]?.[parts[3]];
      if (target === undefined) {
        console.error(
          `unresolved ref ${ref} in filtered doc for ${method.toUpperCase()} ${path}`,
        );
        failures += 1;
      }
    }

    const docItem = (doc.paths as any)?.[path];
    for (const itemKey of Object.keys(pathItem)) {
      if (
        !HTTP_METHODS.has(itemKey.toLowerCase()) &&
        !(itemKey in (docItem ?? {}))
      ) {
        console.error(
          `path-item key "${itemKey}" dropped for ${path} (${method.toUpperCase()})`,
        );
        failures += 1;
      }
    }
  }
}

if (failures > 0) {
  console.error(`filtered OpenAPI check failed with ${failures} problem(s)`);
  process.exit(1);
}
console.log(`Filtered OpenAPI documents valid for ${checked} operations.`);
