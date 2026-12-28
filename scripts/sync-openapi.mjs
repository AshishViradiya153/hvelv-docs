import { readFileSync, renameSync, writeFileSync } from 'node:fs';

const checkOnly = process.argv.includes('--check');
const source = process.env.OPENAPI_SOURCE ?? './openapi.json';
const target = process.env.OPENAPI_TARGET ?? './openapi.json';
const spec = JSON.parse(readFileSync(source, 'utf8'));

const tagNames = {
  Datarooms: 'Data rooms',
  'API Keys': 'API keys',
  'Brand Kits': 'Branding',
};

/** Docs-only regrouping for routes the product tags as "Other". First match wins, so keep specific paths above general ones. */
const pathTagOverrides = [
  [/^\/collect-visits(?:\/|$)/, 'Analytics'],
  [/^\/visits(?:\/|$)/, 'Analytics'],
  [/^\/contacts(?:\/|$)/, 'Viewers'],
  [/^\/watermark-configs(?:\/|$)/, 'Branding'],
  [/^\/link-invitation-(?:settings|templates)(?:\/|$)/, 'Links'],
  [/^\/workbench(?:\/|$)/, 'Documents'],
  [/^\/content(?:\/|$)/, 'Documents'],
  [/^\/upload-image(?:\/|$)/, 'Documents'],
  [/^\/storage\/audit-logs(?:\/|$)/, 'Analytics'],
  [/^\/nodes(?:\/|$)/, 'Folders'],
];

const tagDescriptions = {
  Branding: 'Brand kits, watermark presets, and viewer appearance.',
};

const prose = [
  ['Advanced+', 'Advanced'],
  ['Business Plus', 'Business+'],
  ['`processing` versions', '`processingStatus` versions'],
  ['Dataroom-scoped', 'Data room-scoped'],
  ['dataroom-scoped', 'data room-scoped'],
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
  // The product spec carries older permission-key prose; runtime enforces minRole.
  ['Requires `members:invite`.', 'Requires the **Admin** or **Owner** role.'],
  ['Requires the `developers:webhooks` permission.', 'Requires the **Admin** or **Owner** role.'],
  ['Requires `datarooms:manage`.', 'Requires the **Admin** or **Owner** role.'],
  ['Requires `library:delete` and an unnarrowed key;', 'Requires an unnarrowed key;'],
  [
    'Requires `Idempotency-Key` and the `library:upload` permission.',
    'Requires `Idempotency-Key`.',
  ],
  [
    'Requires `contacts:groups` and the `links:permissions` permission.',
    'Requires the **Admin** or **Owner** role.',
  ],
  [
    'Requires `Idempotency-Key` and the `contacts:groups` permission.',
    'Requires `Idempotency-Key` and the **Admin** or **Owner** role.',
  ],
  ['Requires the `contacts:groups` permission.', 'Requires the **Admin** or **Owner** role.'],
  [
    'requires the `developers:api_keys` permission.',
    'requires an owner or admin dashboard session.',
  ],
  [
    'replays the first response for 24h (`Idempotency-Replayed: true`)',
    'replays the first response for 24h (`Idempotency-Replayed: true`); `POST /uploads` replays for 30 minutes',
  ],
];

const operationDescriptions = {
  listDataroomAuditLogs:
    'Data room audit trail. Viewer events are returned by default; pass `actorType=all` to include team and system events (requires Advanced, `fullAuditLogs`). Incremental `since` reads at most 2000 matching events per window; each response returns up to `limit` rows (1-100). Follow `nextCursor` until it is null. Not combinable with `verifiedOnly`.',
  updateLinkPermissions:
    'Batch-apply permission grants to a data room link; omitted targets are unchanged. Returns the resulting grants plus the number of changed targets.',
  getLinkPermissions:
    'Explicit permission grants by document or folder for a data room link, aggregated across placements. Out-of-scope → 404.',
  listDatarooms:
    'Page through data rooms, newest first, with `limit` + `cursor`. Use `?isArchived=true` for archived rooms and `?expand=owner` to embed the owner. Data-room-narrowed keys see only allowlisted rooms; link-narrowed keys cannot list.',
  getDataroom:
    'A single data room. `?expand=owner` embeds the data room owner ({id, name, image}); `?fields=` projects top-level keys. Out-of-scope → 404.',
  getApiKey:
    "Return an API key's non-secret fields (role, owner, narrowing, expiry, IP allowlist); dashboard session only.",
  updateApiKey:
    "Update an API key's name, role, expiry, data room or link narrowing, or IP allowlist; dashboard session only.",
  deleteLink:
    'Archive a link (soft delete). PATCH with `isArchived=false` restores it. Returns 204.',
  listGroupMembers:
    "Page through a group's viewers, most recently added first, with `limit` + `cursor`. Out-of-scope → 404.",
  listWebhookDeliveries:
    "Page through an endpoint's delivery history, newest first; use `?type=` to filter by event type. Out-of-scope → 404.",
  listDocumentVersions: 'Versions, newest first; page with `limit` + `cursor`. Out-of-scope → 404.',
  sendTestEvent:
    "Send a synthetic `test.ping` through the real signing, retry, and history pipeline. Ignores the endpoint's event filter. Limited to 10 per rolling hour per organization member. Requires `Idempotency-Key`.",
  listDeadLetters:
    'Outbox rows that exhausted relay attempts, newest first (max 100, default 50). Page with `limit`.',
  replayWebhookDeliveries:
    'Re-queue failed deliveries in a window (max 90 days, 500 rows). A window with failed deliveries on a disabled endpoint returns 409. Requires `Idempotency-Key`.',
  getDocumentEngagedViewers:
    'Viewers who engaged with a document, with per-viewer activity for the selected date range, version, data room, group, link, or viewer email.',
  listDocumentAnalyticsViewers:
    'Viewer filter options for a document analytics view: email, name, and activity for the selected scope.',
  getDocumentVersionAnalytics:
    'Aggregate analytics for one document version: views, unique viewers, downloads, and time spent.',
  getVersionAveragePageDuration: 'Average time spent on each page of a document version.',
  getVersionBreakdown: 'Per-page or per-viewer engagement breakdown for a document version.',
  getVersionCoreMetrics:
    'Core metrics for a document version: views, unique viewers, downloads, average time, and completion.',
  getDocumentDownloadsOverTime: 'Download counts for a document version, bucketed over time.',
  getVersionPlaybackDropoff:
    'Video playback drop-off for a document version: how many viewers reached each segment.',
  getDocumentViewsOverTime: 'View counts for a document version, bucketed over time.',
  getRoomBreadcrumbs: 'Folder breadcrumb chain for a node inside a data room.',
  listDataroomAuditActors:
    'Distinct audit-log actors (members, viewers, system, API keys) available as filters for a data room.',
  listDataroomAuditTargets:
    'Distinct audit-log targets (documents, folders, links, groups) available as filters for a data room.',
  getRoomDocumentCount: 'Count of document placements in a data room.',
  getDataroomLinkPermissions:
    'Explicit permission grants by document or folder for a data room link, aggregated across placements.',
  downloadDataroomFolder:
    'Queue a ZIP download of a data room folder. Requires `Idempotency-Key`; poll the job through `/downloads`.',
  listDataroomRecentVisits:
    'Recent viewer visits in a data room, newest first, with viewer and document context.',
  listDataroomViewerTargets: 'Viewer filter options for a data room analytics view.',
  createRoomNode: 'Create a section or folder in a data room, optionally under a parent folder.',
  updateRoomNode: 'Rename or move a data room section, folder, or document.',
  trashRoomNode: 'Move a data room node and its contents to the room trash.',
  restoreRoomNode: 'Restore a trashed data room node.',
  destroyRoomNode: 'Permanently delete a trashed data room node.',
  rebalanceRoomNodes: 'Rebalance sibling order values in a data room after many moves.',
  createNode: 'Create a folder in the library or personal space, optionally under a parent folder.',
  updateNode:
    'Rename or move a library or personal folder node; a node can move between the two spaces.',
  trashNode: 'Move a library or personal folder node and its contents to trash.',
  restoreNode: 'Restore a trashed library or personal folder node.',
};

const operationResponses = {
  listDatarooms: { 200: 'Data rooms' },
  getDataroom: { 200: 'Data room' },
  createDataroom: { 201: 'Created data room' },
  listDataroomAuditLogs: { 403: 'Advanced plan required for `actorType=all`' },
};

const descriptionProse = [
  ['Datarooms ', 'Data rooms '],
  ['Dataroom ', 'Data room '],
  ['a dataroom', 'a data room'],
  ['the dataroom', 'the data room'],
  ['dataroom link', 'data room link'],
  ['dataroom visit', 'data room visit'],
  ['dataroom settings', 'data room settings'],
  ['datarooms', 'data rooms'],
  ['dataroom.', 'data room.'],
  ['dataroom,', 'data room,'],
  ['dataroom ', 'data room '],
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
              applyProse,
              prose.reduce((text, rule) => applyProse(text, rule, false), value),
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

for (const [name, description] of Object.entries(tagDescriptions)) {
  if (!spec.tags.some((tag) => tag.name === name)) {
    spec.tags.push({ name, description });
  }
}

for (const [routePath, operations] of Object.entries(spec.paths ?? {})) {
  const override = pathTagOverrides.find(([pattern]) => pattern.test(routePath));
  if (!override) continue;
  for (const operation of Object.values(operations)) {
    if (operation && typeof operation === 'object' && Array.isArray(operation.tags)) {
      operation.tags = [override[1]];
    }
  }
}

// Permission identifiers such as `datarooms:manage` must survive prose
// rewrites; the plural "datarooms" also appears as an English word.
const PROTECTED_IDENTIFIER = /\b(datarooms)(?=:)/g;
const IDENTIFIER_TOKEN = '\u0000DATAROOMS\u0000';

function applyProse(text, [from, to], protect = true) {
  if (to.includes(from) && text.includes(to)) return text;
  if (!protect) return text.split(from).join(to);
  return text
    .replace(PROTECTED_IDENTIFIER, IDENTIFIER_TOKEN)
    .split(from)
    .join(to)
    .replaceAll(IDENTIFIER_TOKEN, 'datarooms');
}

/** Rewrite prose only. Enums, examples, defaults, and identifiers stay exact. */
function patch(value, applyText = false) {
  if (typeof value === 'string') {
    return applyText ? prose.reduce((text, rule) => applyProse(text, rule, false), value) : value;
  }
  if (Array.isArray(value)) return value.map((item) => patch(item, applyText));
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value).map(([key, inner]) => [
        key,
        key === 'tags' && Array.isArray(inner)
          ? inner.map((tag) => tagNames[tag] ?? tag)
          : patch(inner, key === 'description' || key === 'summary'),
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

for (const operations of Object.values(patched.paths)) {
  for (const operation of Object.values(operations)) {
    if (!operation || typeof operation !== 'object') continue;
    if (operation['x-auth'] === 'session') {
      operation.security = [{ sessionAuth: [] }];
    }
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
    operation.parameters = operation.parameters.filter((parameter) => parameter.name !== 'expand');
  }
}

for (const operations of Object.values(patched.paths)) {
  for (const operation of Object.values(operations)) {
    if (!operation || typeof operation !== 'object') continue;
    if (typeof operation.summary === 'string') {
      operation.summary = sentenceCase(
        operation.summary.split('Dataroom').join('Data room').split('Api Key').join('API key'),
      );
    }
  }
}

const output = `${JSON.stringify(patched, null, 2)}\n`;

if (checkOnly) {
  let current;
  try {
    current = readFileSync(target, 'utf8');
  } catch (error) {
    if (error.code === 'ENOENT') {
      console.error(`OpenAPI spec not found: ${target}`);
      process.exit(1);
    }
    throw error;
  }
  if (current !== output) {
    console.error(`OpenAPI spec is stale. Run: pnpm docs:sync && pnpm docs:generate`);
    process.exit(1);
  }
  console.log('OpenAPI spec is in sync');
} else {
  const temporary = `${target}.tmp`;
  writeFileSync(temporary, output);
  renameSync(temporary, target);
  console.log(`Synced ${source} -> ${target}`);
}
