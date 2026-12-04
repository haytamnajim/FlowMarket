/**
 * Sanitize n8n workflow JSON for safe sharing. NO secrets are read back or printed.
 *
 * Reads raw JSON (default private/n8n-json/*.json) and writes safe copies
 * (default private/safe-n8n-json/<id>.json) keeping workflow structure
 * (name,type,typeVersion,position,connections,settings safe fields) but removing
 * credentials and redacting any secret-like values. NEVER serve raw private/.
 *
 * Usage:
 *   node scripts/sanitize-workflow.cjs [--src private/n8n-json] [--out private/safe-n8n-json] [--report]
 */
const fs = require('fs');
const path = require('path');

const args = process.argv.slice(2);
function arg(name, def) { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : def; }
const SRC = arg('--src', 'private/n8n-json');
const OUT = arg('--out', 'private/safe-n8n-json');
const REPORT = args.includes('--report');

const SECRET_KEYS = new RegExp([
  'apikey', 'api_key', 'api-key', '\\btoken\\b', 'accesstoken', 'access_token', 'refreshtoken', 'refresh_token',
  'idtoken', 'id_token', '\\bsecret\\b', 'clientsecret', 'client_secret', '\\bpassword\\b', 'passwd', '\\bpwd\\b',
  'authorization', 'bearer', 'privatekey', 'private_key', 'webhooksecret', 'webhook_secret', 'signingsecret',
  'signing_secret', '\\bcookie\\b', '\\bsession\\b', 'encryptionkey', 'encryption_key', 'connectionstring',
  'connection_string', 'apikeyvalue', 'credentials', 'credential', 'key', 'salt',
].join('|'), 'i');

const SECRET_VALUE = new RegExp([
  'BEGIN [A-Z ]*PRIVATE KEY', 'eyJ[A-Za-z0-9_-]+\\.eyJ[A-Za-z0-9_-]+\\.[A-Za-z0-9_-]+',
  'sb_(publishable|secret)_[A-Za-z0-9]+', 'sk-[A-Za-z0-9]{16,}', 'xox[bp]-[A-Za-z0-9-]+', 'Bearer\\s+[A-Za-z0-9._-]+',
].join('|'), 'i');

function redactUrl(u) {
  if (typeof u !== 'string') return u;
  return u.replace(/([?&](?:key|token|api_key|apikey|access_token|secret|password|signature|sig|auth)=)[^&]*/gi, '$1__REDACTED__');
}

function cleanKey(k) { return String(k); }

function sanitizeValue(key, value, removed) {
  if (SECRET_KEYS.test(cleanKey(key))) { removed.push(cleanKey(key)); return undefined; } // drop
  if (typeof value === 'string') {
    let v = redactUrl(value);
    if (SECRET_VALUE.test(v)) { removed.push(cleanKey(key)); return '__REDACTED__'; }
    return v;
  }
  if (Array.isArray(value)) return value.map((item) => sanitizeValue(key, item, removed)).filter((x) => x !== undefined);
  if (value && typeof value === 'object') return sanitizeObject(value, removed);
  return value;
}

function sanitizeObject(obj, removed) {
  if (!obj || typeof obj !== 'object') return obj;
  const out = {};
  // n8n header/query/body parameter pairs: {name, value}. If the name is
  // secret-like, redact the value (and it would be dropped as a key anyway).
  const nameIsSecret =
    typeof obj.name === 'string' &&
    (SECRET_KEYS.test(obj.name) || /authorization|cookie|api-key|x-api|bearer/i.test(obj.name));
  for (const [k, v] of Object.entries(obj)) {
    if (k === 'credentials' || k.toLowerCase() === 'credentials') { removed.push('credentials'); continue; }
    let value = v;
    if (nameIsSecret && k.toLowerCase() === 'value') { removed.push(obj.name); value = undefined; }
    const sv = sanitizeValue(k, value, removed);
    if (sv !== undefined) out[k] = sv;
  }
  return out;
}

function sanitizeWorkflow(wf, removed) {
  const safe = sanitizeObject(wf, removed);
  // explicitly drop known n8n secret carriers if present
  delete safe.credentials;
  if (safe.nodes) {
    safe.nodes = safe.nodes.map((n) => {
      const { credentials, ...rest } = n; // drop credential refs
      removed.push('credentials'); void credentials;
      return sanitizeObject(rest, removed);
    });
  }
  return safe;
}

const files = fs.readdirSync(SRC).filter((f) => f.endsWith('.json') && f !== '_index.json');
fs.mkdirSync(OUT, { recursive: true });

let totalRemoved = 0;
for (const f of files) {
  let raw;
  try { raw = JSON.parse(fs.readFileSync(path.join(SRC, f), 'utf8')); } catch { console.error('JSON invalide ignore:', f); continue; }
  const removed = [];
  const safe = sanitizeWorkflow(raw, removed);
  // Name output by source slug filename (stable, non-secret); NOT raw.id.
  const id = path.basename(f, '.json');
  const outPath = path.join(OUT, id + '.json');
  fs.writeFileSync(outPath, JSON.stringify(safe, null, 2));
  totalRemoved += removed.length;
  if (REPORT) console.log(f, '->', id + '.json', '| champs retires/redactes:', removed.length); // counts only, no values
}
console.log(`${files.length} workflows sanitises -> ${OUT} | champs sensibles retires/redactes: ${totalRemoved}`);
console.log('RAW private/n8n-json NON touche; rien publie; aucune valeur affichee.');
