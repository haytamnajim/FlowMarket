/**
 * Validate captures and copy them into public/workflow-images.
 * Refuses to copy on ANY mismatch. No secrets.
 *
 * Env:
 *   SRC   capture output dir (default /tmp/n8n-real-captures)
 *   DEST  target public/workflow-images (required)
 *   COUNT expected number of PNGs (default 56)
 *   WIDTH expected width (default 1558)
 *   HEIGHT expected height (default 876)
 */
const fs = require('fs');
const path = require('path');

const SRC = process.env.SRC || '/tmp/n8n-real-captures';
const DEST = process.env.DEST;
const COUNT = Number(process.env.COUNT || 56);
const WIDTH = Number(process.env.WIDTH || 1558);
const HEIGHT = Number(process.env.HEIGHT || 876);

if (!DEST) { console.error('DEST manquant (public/workflow-images)'); process.exit(1); }

const failuresPath = path.join(SRC, '_failures.json');
if (!fs.existsSync(failuresPath)) { console.error('_failures.json absent: serie non terminee'); process.exit(1); }
const failures = JSON.parse(fs.readFileSync(failuresPath, 'utf8'));
if (failures.length) {
  console.error('Captures en echec:', failures.map((f) => f.name + ' (' + f.error + ')').join(', '));
  process.exit(1);
}

const files = fs.readdirSync(SRC).filter((f) => f.endsWith('.png'));
if (files.length !== COUNT) { console.error(`Nombre inattendu: ${files.length} (attendu ${COUNT})`); process.exit(1); }

let total = 0;
const wrong = [];
for (const f of files) {
  const buf = fs.readFileSync(path.join(SRC, f));
  if (buf.subarray(0, 8).toString('hex') !== '89504e470d0a1a0a') { wrong.push(f + ' (signature PNG invalide)'); continue; }
  const width = buf.readUInt32BE(16);
  const height = buf.readUInt32BE(20);
  if (width !== WIDTH || height !== HEIGHT) { wrong.push(`${f} (${width}x${height})`); continue; }
  if (!fs.existsSync(path.join(DEST, f))) { wrong.push(f + ' (aucune cible du meme nom)'); continue; }
  total += buf.length;
}
if (wrong.length) { console.error('Non conforme:\n' + wrong.join('\n')); process.exit(1); }

for (const f of files) fs.copyFileSync(path.join(SRC, f), path.join(DEST, f));
console.log(`${files.length} captures ${WIDTH}x${HEIGHT} copiees (${(total / 1024 / 1024).toFixed(2)} Mo)`);
