// One-off: remove declarations that are always overridden by a later
// declaration of the same property under the identical selector and
// at-rule context (same specificity, later wins within its importance
// tier). Shorthands only dedupe against themselves (margin vs margin-top
// are distinct keys), custom properties stay case-sensitive, and rules
// inside @keyframes are skipped.
import { readFileSync, writeFileSync } from 'node:fs';

import postcss from 'postcss';

const file = 'app/marketing.css';
const css = readFileSync(file, 'utf8');
const root = postcss.parse(css);

function contextOf(node) {
  const parts = [];
  let parent = node.parent;
  while (parent && parent.type !== 'root') {
    if (parent.type === 'atrule') {
      parts.unshift(`@${parent.name} ${parent.params}`.trim());
    }
    parent = parent.parent;
  }
  return parts.join('|');
}

function inKeyframes(node) {
  let parent = node.parent;
  while (parent && parent.type !== 'root') {
    if (parent.type === 'atrule' && /keyframes/i.test(parent.name)) {
      return true;
    }
    parent = parent.parent;
  }
  return false;
}

const seen = new Map();
const removals = [];
let removed = 0;

root.walkRules((rule) => {
  if (inKeyframes(rule)) return;
  const key = `${contextOf(rule)}::${rule.selector
    .replace(/\s+/g, ' ')
    .trim()}`;
  let byProp = seen.get(key);
  if (!byProp) {
    byProp = new Map();
    seen.set(key, byProp);
  }
  for (const decl of [...rule.nodes].filter((n) => n.type === 'decl')) {
    const prop = decl.prop.startsWith('--')
      ? decl.prop
      : decl.prop.toLowerCase();
    const prev = byProp.get(prop);
    if (!prev) {
      byProp.set(prop, decl);
      continue;
    }
    if (prev.important && !decl.important) {
      removals.push(decl);
    } else {
      removals.push(prev);
      byProp.set(prop, decl);
    }
  }
});

for (const node of removals) {
  node.remove();
  removed += 1;
}

let pruned = 0;
root.walkRules((rule) => {
  if (!rule.nodes || rule.nodes.length === 0) {
    rule.remove();
    pruned += 1;
  }
});

const out = root.toString();
writeFileSync(file, out);
console.log(
  `removed ${removed} overridden declarations, pruned ${pruned} empty rules; bytes ${css.length} -> ${out.length}`,
);
