/*
 * OPENAPI_SOURCE and OPENAPI_TARGET both default to ./openapi.json (self-copy,
 * used by --check). To refresh from the product, export a session-authenticated
 * spec (see apps/web/scripts/export-openapi.mjs in the product repo) to a temp
 * file, then run with OPENAPI_SOURCE=<temp> OPENAPI_TARGET=./openapi.json.
 * Legacy x-required-scopes and current x-required-permissions are both
 * converted to bearerAuth security requirements and then removed.
 */
import { readFileSync, writeFileSync } from 'node:fs';

const checkOnly = process.argv.includes('--check');
const source = process.env.OPENAPI_SOURCE ?? './openapi.json';
const target = process.env.OPENAPI_TARGET ?? './openapi.json';
const spec = JSON.parse(readFileSync(source, 'utf8'));

const tagNames = {
  Datarooms: 'Data rooms',
  'API Keys': 'API keys',
};

const prose = [
  ['Advanced+', 'Advanced'],
  ['`processing` versions', '`processingStatus` versions'],
  ['Dataroom-scoped', 'Data-room-narrowed'],
  ['dataroom-scoped', 'data-room-narrowed'],
  ['data room-scoped', 'data-room-narrowed'],
  ['Dataroom audit', 'Data room audit'],
  ['Dataroom folders', 'Data room folders'],
  ['dataroom/link narrowing', 'data room/link narrowing'],
  ['stamped on every response', 'stamped on API responses'],
  [
    'patterns are `object.action`, `object.*`, or `*.*`.',
    'patterns are `object.action`, `object.*`, `*.action`, or `*.*`.',
  ],
  [
    'Re-queue a delivery with its original idempotency key.',
    'Re-queue a failed delivery with its original ID and a fresh budget of up to 8 attempts.',
  ],
  ['Unknown session `viewId` → empty page.', 'Unknown session `viewId` → 404.'],
  [
    'replays the first response for 24h (`Idempotency-Replayed: true`)',
    'replays the first response for 24h (`Idempotency-Replayed: true`); `POST /uploads` replays for 30 minutes',
  ],
];

const operationDescriptions = {
  listDataroomAuditLogs:
    'Data room audit trail. Viewer events are returned by default; pass `actorType=all` to include team and system events (requires Advanced, `fullAuditLogs`, unless `verifiedOnly=true`). Incremental `since` reads page by `limit` (1-100) with a one-row lookahead; follow `nextCursor` until it is null. Responses can carry `truncated`/`total` in delta mode and `totalCount` with `includeTotal=true`. Not combinable with `verifiedOnly`.',
  updateLinkPermissions:
    'Batch-apply permission grants to a data room link; omitted targets are unchanged. Returns the resulting grants plus the number of changed targets.',
  getLinkPermissions:
    'Explicit permission grants by document or folder for a data room link, aggregated across placements. Out-of-scope → 404.',
  listDatarooms:
    'Page through data rooms, newest first, with `limit` + `cursor`. Use `?isArchived=true` for archived rooms and `?expand=owner` to embed the owner. Data-room-narrowed keys see only allowlisted rooms; link-narrowed keys cannot list.',
  getDataroom:
    'A single data room. `?expand=owner` embeds the data room owner ({id, name, image}); `?fields=` projects top-level keys. Out-of-scope → 404.',
  getApiKey: "Return an API key's non-secret fields; session admin only.",
  updateApiKey:
    "Update an API key's name, role, expiry, data room or link narrowing, or IP allowlist; session admin only.",
  deleteLink:
    'Archive a link (soft delete). PATCH with `isArchived=false` restores it. Returns 204.',
  listGroupMembers:
    "Page through a group's viewers, most recently added first, with `limit` + `cursor`. Out-of-scope → 404.",
  listWebhookDeliveries:
    "Page through an endpoint's delivery history, newest first; use `?type=` to filter by event type. Out-of-scope → 404.",
  listDocumentVersions:
    'Versions, newest first; page with `limit` + `cursor`. Out-of-scope → 404.',
};

const operationResponses = {
  listDatarooms: { 200: 'Data rooms' },
  getDataroom: { 200: 'Data room' },
  createDataroom: { 201: 'Created data room' },
  listDataroomAuditLogs: { 403: 'Advanced plan required for `actorType=all`' },
};

const descriptionProse = [
  ['a dataroom', 'a data room'],
  ['the dataroom', 'the data room'],
  ['dataroom link', 'data room link'],
  ['dataroom visit', 'data room visit'],
  ['dataroom settings', 'data room settings'],
  ['datarooms', 'data rooms'],
  ['Share links', 'Links'],
  ['share link', 'link'],
];

const keptCaps = new Set([
  'api',
  'id',
  'url',
  'http',
  'https',
  'ip',
  'otp',
  'qa',
  'seo',
  'csv',
  'zip',
  'dns',
  'dpa',
  'sse',
  'kms',
]);

function sentenceCase(text) {
  return text
    .toLowerCase()
    .split(' ')
    .map((word, index) => {
      const bare = word.replace(/[^a-z0-9]/g, '');
      if (index > 0 && keptCaps.has(bare)) return word.toUpperCase();
      return index === 0 ? word.charAt(0).toUpperCase() + word.slice(1) : word;
    })
    .join(' ');
}

function patchDescriptions(node) {
  if (Array.isArray(node)) return node.map(patchDescriptions);
  if (node && typeof node === 'object') {
    return Object.fromEntries(
      Object.entries(node).map(([key, value]) => [
        key,
        (key === 'description' || key === 'summary') && typeof value === 'string'
          ? descriptionProse.reduce(
              (text, [from, to]) => text.split(from).join(to),
              value,
            )
          : patchDescriptions(value),
      ]),
    );
  }
  return node;
}

spec.servers = [
  { url: 'https://app.hvelv.io/api/v1', description: 'Cloud' },
  { url: 'http://localhost:3000/api/v1', description: 'Self-hosted / local' },
];

spec.tags = (spec.tags ?? []).map((tag) => ({
  ...tag,
  name: tagNames[tag.name] ?? tag.name,
}));

function applyProse(text, [from, to]) {
  if (to.includes(from) && text.includes(to)) return text;
  return text.split(from).join(to);
}

function patch(value) {
  if (typeof value === 'string') {
    return prose.reduce(applyProse, value);
  }
  if (Array.isArray(value)) return value.map(patch);
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value).map(([key, inner]) => [
        key,
        key === 'tags' && Array.isArray(inner)
          ? inner.map((tag) => tagNames[tag] ?? tag)
          : patch(inner),
      ]),
    );
  }
  return value;
}

const patched = patchDescriptions(patch(spec));

patched.components ??= {};
patched.components.securitySchemes ??= {};
patched.paths ??= {};
patched.components.securitySchemes.sessionAuth = {
  type: 'apiKey',
  in: 'cookie',
  name: 'hvelv.session_token',
  description: 'Workspace session cookie used by API key management routes.',
};

// x-required-permissions ships as { all: [...], any: [...] } in the product
// spec (legacy exports used a flat x-required-scopes array). OpenAPI security
// is AND within one requirement and OR across requirements, so
// AND(all) x OR(any) expands to one requirement per `any` permission.
function permissionSecurity(permissions) {
  if (Array.isArray(permissions)) {
    return permissions.length > 0
      ? [{ bearerAuth: permissions }]
      : undefined;
  }
  if (permissions && typeof permissions === 'object') {
    const all = Array.isArray(permissions.all) ? permissions.all : [];
    const any = Array.isArray(permissions.any) ? permissions.any : [];
    if (any.length === 0) {
      return all.length > 0 ? [{ bearerAuth: all }] : undefined;
    }
    return any.map((permission) => ({
      bearerAuth: [...new Set([...all, permission])],
    }));
  }
  return undefined;
}

for (const operations of Object.values(patched.paths)) {
  for (const operation of Object.values(operations)) {
    if (!operation || typeof operation !== 'object') continue;
    const permissions = permissionSecurity(
      operation['x-required-permissions'],
    );
    if (operation['x-auth'] === 'session') {
      operation.security = [{ sessionAuth: [] }];
    } else if (permissions !== undefined) {
      operation.security = permissions;
    } else if (
      Array.isArray(operation['x-required-scopes']) &&
      operation['x-required-scopes'].length > 0
    ) {
      operation.security = [{ bearerAuth: operation['x-required-scopes'] }];
    }
    delete operation['x-auth'];
    delete operation['x-required-scopes'];
    delete operation['x-required-permissions'];
  }
}

const errorsGet = patched.paths['/errors']?.get;
if (errorsGet?.responses) delete errorsGet.responses['401'];

const uploadKey = patched.paths['/uploads']?.post?.parameters?.find(
  (parameter) => parameter.name === 'Idempotency-Key',
);
if (uploadKey?.schema?.description) {
  uploadKey.schema.description = uploadKey.schema.description.replace(
    'for 24h.',
    'for 30 minutes.',
  );
}

for (const operations of Object.values(patched.paths)) {
  for (const operation of Object.values(operations)) {
    if (!operation || typeof operation !== 'object') continue;
    const description = operationDescriptions[operation.operationId];
    if (description) operation.description = description;
    const responses = operationResponses[operation.operationId];
    if (!responses) continue;
    for (const [status, text] of Object.entries(responses)) {
      if (operation.responses?.[status]) {
        operation.responses[status].description = text;
      }
    }
  }
}

for (const path of ['/folders', '/folders/{id}']) {
  const operation = patched.paths[path]?.get;
  if (operation?.parameters) {
    operation.parameters = operation.parameters.filter(
      (parameter) => parameter.name !== 'expand',
    );
  }
}

for (const operations of Object.values(patched.paths)) {
  for (const operation of Object.values(operations)) {
    if (typeof operation.summary === 'string') {
      operation.summary = sentenceCase(
        operation.summary
          .split('Dataroom')
          .join('Data room')
          .split('Api Key')
          .join('API key'),
      );
    }
  }
}

const output = `${JSON.stringify(patched, null, 2)}\n`;

if (checkOnly) {
  if (readFileSync(target, 'utf8') !== output) {
    console.error(`OpenAPI spec is stale. Run: pnpm docs:sync && pnpm docs:generate`);
    process.exit(1);
  }
  console.log('OpenAPI spec is in sync');
} else {
  if (source === target) {
    console.warn(
      'WARNING: OPENAPI_SOURCE equals OPENAPI_TARGET; re-patching the synced spec in place. Set OPENAPI_SOURCE to a fresh product export to refresh content.',
    );
  }
  writeFileSync(target, output);
  console.log(`Synced ${source} -> ${target}`);
}
