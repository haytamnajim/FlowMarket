/**
 * Run INSIDE the n8n container (n8n v2.48.x).
 * Generates a temporary `n8n-auth` session JWT for the existing owner WITHOUT
 * changing the password, writing it to a temp JSON file OUTSIDE any repo.
 *
 *   docker exec n8n-docker-n8n-1 node /tmp/make-session.cjs
 *
 * Output file (env N8N_SESSION_OUT, default /tmp/n8n-session.json):
 *   {"token":"<jwt>","email":"<owner email>","userId":"<id>"}
 *
 * The token is a normal session credential: keep it in temp, never commit it.
 */
const crypto = require('crypto');
const fs = require('fs');

const N8N_HOME = process.env.N8N_HOME || '/home/node/.n8n';
const OUT = process.env.N8N_SESSION_OUT || '/tmp/n8n-session.json';
const SESSION_TTL = process.env.N8N_SESSION_TTL || '24h';

function findModule(name) {
  const candidates = [
    `/usr/local/lib/node_modules/n8n/node_modules/${name}`,
    `/usr/local/lib/node_modules/${name}`,
  ];
  for (const p of candidates) {
    try { return require(p); } catch { /* try next */ }
  }
  return require(name);
}

const sqlite3 = findModule('sqlite3');
const jwt = findModule('jsonwebtoken');

const config = JSON.parse(fs.readFileSync(`${N8N_HOME}/config`, 'utf8'));
const db = new sqlite3.Database(`${N8N_HOME}/database.sqlite`, sqlite3.OPEN_READONLY);

function decryptGcm(data, key) {
  const keyBuf = Buffer.from(key, 'hex');
  const buf = Buffer.from(data, 'base64');
  if (buf[0] !== 1) throw new Error('version GCM inconnue: ' + buf[0]);
  const salt = buf.subarray(1, 33);
  const authTag = buf.subarray(33, 49);
  const ciphertext = buf.subarray(49);
  const derived = Buffer.from(crypto.hkdfSync('sha256', keyBuf, salt, 'n8n-encryption-v1', 44));
  const decipher = crypto.createDecipheriv('aes-256-gcm', derived.subarray(0, 32), derived.subarray(32, 44), {
    authTagLength: 16,
  });
  decipher.setAuthTag(authTag);
  return Buffer.concat([decipher.update(ciphertext), decipher.final()]).toString('utf8');
}

db.get("SELECT value FROM deployment_key WHERE type='signing.jwt' AND status='active'", (err, row) => {
  if (err || !row) { console.error('signing.jwt introuvable', err || ''); process.exit(1); }
  // n8n wraps signing secrets with a DEK derived from the instance encryption key.
  const dekKey = crypto.createHash('sha256').update(config.encryptionKey).digest('hex');
  const jwtSecret = decryptGcm(row.value, dekKey);

  db.get('SELECT id, email, password, mfaEnabled, mfaSecret FROM user LIMIT 1', (e2, user) => {
    if (e2 || !user) { console.error('utilisateur introuvable', e2 || ''); process.exit(1); }
    const payloadParts = [user.email, user.password];
    if (user.mfaEnabled && user.mfaSecret) payloadParts.push(user.mfaSecret);
    const hash = crypto.createHash('sha256').update(payloadParts.join(':')).digest('base64').substring(0, 10);

    const token = jwt.sign({ id: user.id, hash, usedMfa: false }, jwtSecret, {
      algorithm: 'HS256',
      audience: 'n8n:session',
      expiresIn: SESSION_TTL,
    });

    fs.writeFileSync(OUT, JSON.stringify({ token, email: user.email, userId: user.id }));
    // NOTE: never print the token.
    console.log('Session temporaire generee pour', user.email, '->', OUT);
    db.close();
  });
});
