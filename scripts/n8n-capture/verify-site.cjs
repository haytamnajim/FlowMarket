/**
 * HTTP verification of the built site. No secrets.
 *
 * Env:
 *   BASE        site base URL (default http://localhost:3001)
 *   GALLERY     gallery path (default /workflows/all-workflows)
 *   SLUG        detail slug to check (optional)
 *   PUBLIC_DIR  project public dir for MD5 compare (default <cwd>/public)
 *   COUNT       expected card/image count (default 56)
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const BASE = process.env.BASE || 'http://localhost:3001';
const GALLERY = process.env.GALLERY || '/workflows/all-workflows';
const PUBLIC_DIR = process.env.PUBLIC_DIR || path.join(process.cwd(), 'public');
const COUNT = Number(process.env.COUNT || 56);

(async () => {
  const page = await fetch(BASE + GALLERY);
  const html = await page.text();
  const cards = (html.match(/href="\/workflows\/[^"]+"/g) || []).length;
  const urls = [...new Set(html.match(/\/workflow-images\/[^"'\s>]+\.png/g) || [])];

  let ok = 0;
  const bad = [];
  for (const url of urls) {
    const res = await fetch(BASE + url);
    const buf = Buffer.from(await res.arrayBuffer());
    const file = path.join(PUBLIC_DIR, decodeURIComponent(url));
    const same = fs.existsSync(file) &&
      crypto.createHash('md5').update(buf).digest('hex') ===
      crypto.createHash('md5').update(fs.readFileSync(file)).digest('hex');
    const type = res.headers.get('content-type') || '';
    if (res.status === 200 && type.includes('image/png') && same) ok++;
    else bad.push({ url, status: res.status, type, same });
  }

  console.log('Page galerie: HTTP', page.status, '| Cartes:', cards, '| Images distinctes:', urls.length);
  console.log(`Images servies et identiques au disque: ${ok}/${urls.length}`);
  if (bad.length) console.log(JSON.stringify(bad, null, 2));

  if (process.env.SLUG) {
    const detail = await fetch(BASE + process.env.SLUG);
    const dhtml = await detail.text();
    const dimg = (dhtml.match(/\/workflow-images\/[^"'\s>]+\.png/g) || [])[0] || null;
    console.log('Page detail: HTTP', detail.status, '| image:', dimg);
  }

  const pass =
    page.status === 200 &&
    cards === COUNT &&
    urls.length === COUNT &&
    ok === COUNT &&
    !bad.length;
  console.log(pass ? `OK (${COUNT} apercus verifies)` : 'ECHEC');
  process.exit(pass ? 0 : 1);
})();
