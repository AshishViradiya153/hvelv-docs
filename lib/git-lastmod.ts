import { execSync } from 'node:child_process';
import { statSync } from 'node:fs';
import { join } from 'node:path';

let cache: Map<string, Date> | null = null;
let dirtyCache: Set<string> | null = null;
const mtimeCache = new Map<string, Date>();

/**
 * Latest commit date per docs content file, from a single git log pass.
 * Keys are repo-relative paths (`content/docs/...`). Consumers: sitemap
 * `<lastmod>` and TechArticle `dateModified`. Missing history (packaged
 * build without .git) yields an empty map.
 */
export function getLastModifiedMap(): Map<string, Date> {
  if (cache) return cache;
  cache = new Map();
  try {
    const shallow = execSync('git rev-parse --is-shallow-repository', {
      encoding: 'utf8',
    }).trim();
    if (shallow === 'true') {
      console.warn(
        '[lastmod] shallow git clone detected — sitemap lastmod and dateModified will be incomplete. Deepen the clone (CI: fetch-depth 0; Vercel: git fetch --unshallow in buildCommand).',
      );
    }
  } catch {
    // Not a git checkout; the log below will fail the same way.
  }
  try {
    const output = execSync(
      'git log --pretty=format:%cI --name-only --diff-filter=AMRC -- content/docs',
      { encoding: 'utf8', maxBuffer: 128 * 1024 * 1024 },
    );
    let current: Date | undefined;
    for (const line of output.split('\n')) {
      const trimmed = line.trim();
      if (!trimmed) continue;
      if (/^\d{4}-\d{2}-\d{2}T/.test(trimmed)) {
        current = new Date(trimmed);
        continue;
      }
      if (current && !cache.has(trimmed)) cache.set(trimmed, current);
    }
  } catch {
    // No git history available; getLastModified falls back to mtime.
  }
  return cache;
}

/** Working-tree paths with uncommitted changes (including untracked). */
function getDirtyPaths(): Set<string> {
  if (dirtyCache) return dirtyCache;
  dirtyCache = new Set();
  try {
    const output = execSync(
      'git status --porcelain --untracked-files=all -- content/docs',
      { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 },
    );
    for (const line of output.split('\n')) {
      if (!line.trim()) continue;
      let entry = line.slice(3).trim();
      const arrow = entry.indexOf(' -> ');
      if (arrow !== -1) entry = entry.slice(arrow + 4).trim();
      if (entry.startsWith('"') && entry.endsWith('"')) {
        try {
          entry = JSON.parse(entry) as string;
        } catch {
          entry = entry.slice(1, -1);
        }
      }
      dirtyCache.add(entry);
    }
  } catch {
    // Not a git checkout; mtime fallback below still applies per file.
  }
  return dirtyCache;
}

function mtimeOf(relPath: string): Date | undefined {
  const cached = mtimeCache.get(relPath);
  if (cached) return cached;
  try {
    const modified = statSync(join(process.cwd(), relPath)).mtime;
    if (!Number.isNaN(modified.getTime())) {
      mtimeCache.set(relPath, modified);
      return modified;
    }
  } catch {
    // File vanished mid-build; omit the date.
  }
  return undefined;
}

/**
 * Latest modification date for a docs file. Committed, clean files use
 * their latest commit date. Files with uncommitted changes — including
 * not-yet-committed files that have no commit date at all — fall back
 * to their working-tree mtime (the newest of the two). In CI/Vercel
 * the tree is clean, so git dates win there.
 */
export function getLastModified(contentPath: string): Date | undefined {
  const rel = `content/docs/${contentPath}`;
  const gitDate = getLastModifiedMap().get(rel);
  if (gitDate && !getDirtyPaths().has(rel)) return gitDate;
  const mtime = mtimeOf(rel);
  if (mtime && (!gitDate || mtime > gitDate)) return mtime;
  return gitDate;
}
