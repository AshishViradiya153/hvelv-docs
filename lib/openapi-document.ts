import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

/**
 * Per-operation OpenAPI documents for the API reference.
 *
 * `preloadOpenAPIPage` embeds the entire bundled spec (2 MB, 238
 * operations) into every API page's RSC payload. The renderer only ever
 * displays one operation per page, so we filter server-side to that
 * operation (plus path-item siblings like `parameters`/`servers`, the
 * top-level `security`, and transitively referenced components).
 *
 * Safety contract: any ref this filter cannot resolve locally
 * (non-component internal refs, external file refs, missing components,
 * path-item `$ref`s) returns `undefined`, and the caller falls back to
 * the full preload. Filtering must never silently drop content.
 */

type JsonObject = Record<string, unknown>;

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

let specPromise: Promise<JsonObject> | undefined;
const documentCache = new Map<string, JsonObject>();

function isObject(value: unknown): value is JsonObject {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function collectRefs(node: unknown, refs: Set<string>): void {
  if (typeof node === 'string') {
    if (node.startsWith('#/') || /^[^#]+\.json($|#)/.test(node)) refs.add(node);
    return;
  }
  if (Array.isArray(node)) {
    for (const item of node) collectRefs(item, refs);
    return;
  }
  if (isObject(node)) {
    for (const value of Object.values(node)) collectRefs(value, refs);
  }
}

function decodeSegment(segment: string): string {
  return segment.replace(/~1/g, '/').replace(/~0/g, '~');
}

async function loadSpec(): Promise<JsonObject> {
  specPromise ??= readFile(join(process.cwd(), 'openapi.json'), 'utf8')
    .then((text) => JSON.parse(text) as JsonObject)
    .catch((error: unknown) => {
      specPromise = undefined;
      throw error;
    });
  return specPromise;
}

export async function getFilteredDocument(
  path: string,
  method: string,
): Promise<JsonObject | undefined> {
  try {
    return await buildFilteredDocument(path, method);
  } catch {
    return undefined;
  }
}

async function buildFilteredDocument(
  path: string,
  method: string,
): Promise<JsonObject | undefined> {
  const normalizedMethod = method.toLowerCase();
  const key = `${normalizedMethod} ${path}`;
  const cached = documentCache.get(key);
  if (cached) return structuredClone(cached);

  const spec = await loadSpec();
  const paths = isObject(spec.paths) ? spec.paths : {};
  const pathItem = isObject(paths[path]) ? paths[path] : undefined;
  if (!pathItem || typeof pathItem.$ref === 'string') return undefined;
  const operation = pathItem[normalizedMethod];
  if (!isObject(operation)) return undefined;

  const allComponents = isObject(spec.components) ? spec.components : {};
  const allRefs = new Set<string>();
  collectRefs(operation, allRefs);

  const components: Record<string, Record<string, unknown>> = {};
  const visited = new Set<string>();
  const queue = [...allRefs];
  while (queue.length > 0) {
    const ref = queue.pop() as string;
    if (visited.has(ref)) continue;
    visited.add(ref);
    if (!ref.startsWith('#/components/')) return undefined;
    const parts = ref.split('/').map(decodeSegment);
    const group = parts[2] ?? '';
    const name = parts[3] ?? '';
    const groupSource = allComponents[group];
    const source = isObject(groupSource) ? groupSource[name] : undefined;
    if (source === undefined) return undefined;
    (components[group] ??= {})[name] = source;
    const nested = new Set<string>();
    collectRefs(source, nested);
    for (const nestedRef of nested) {
      allRefs.add(nestedRef);
      if (!visited.has(nestedRef)) queue.push(nestedRef);
    }
  }
  for (const ref of allRefs) {
    if (!ref.startsWith('#/components/')) return undefined;
  }
  if (allComponents.securitySchemes !== undefined) {
    components.securitySchemes = allComponents.securitySchemes as Record<
      string,
      unknown
    >;
  }

  const filteredPathItem: JsonObject = {};
  for (const [itemKey, itemValue] of Object.entries(pathItem)) {
    if (!HTTP_METHODS.has(itemKey.toLowerCase())) {
      filteredPathItem[itemKey] = itemValue;
    }
  }
  filteredPathItem[normalizedMethod] = operation;

  const document: JsonObject = {
    openapi: spec.openapi,
    info: spec.info,
    servers: spec.servers,
    ...(spec.security !== undefined ? { security: spec.security } : {}),
    paths: { [path]: filteredPathItem },
    components,
  };
  documentCache.set(key, document);
  return structuredClone(document);
}
