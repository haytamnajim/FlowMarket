/**
 * Capture REAL n8n canvas screenshots for every workflow and (optionally) copy them
 * into public/workflow-images with the exact same filenames.
 *
 * No secrets are stored in this file. You need a temporary n8n session cookie
 * (see make-session.cjs inside the n8n container) in a JSON file like
 * {"token":"..."} pointed to by N8N_SESSION_FILE.
 *
 * Requirements:
 *   - private/n8n-json/_index.json   (array of {id,name}; gitignored, NOT committed)
 *   - public/workflow-images/*.png   (existing filenames, kept identical)
 *   - A Playwright-compatible Chromium/Chrome (CHROME_PATH)
 *   - playwright-core available to Node (npm i playwright-core in a scratch dir,
 *     or NODE_PATH pointing at it)
 *
 * Usage:
 *   node scripts/n8n-capture/make-session.cjs   # inside n8n container -> writes N8N_SESSION_FILE
 *   N8N_SESSION_FILE=/tmp/n8n-session.json \
 *   node scripts/n8n-capture/capture-all-real.cjs ["filter1|filter2"] [--copy]
 *
 * Env:
 *   PROJECT_ROOT   repo root (default: process.cwd())
 *   N8N_BASE_URL   n8n URL (default: http://localhost:5678)
 *   N8N_SESSION_FILE  session JSON (default: /tmp/n8n-session.json)
 *   OUT_DIR        output dir for captures (default: <tmp>/n8n-real-captures)
 *   CHROME_PATH    Chromium/Chrome executable
 */
const fs = require('fs');
const os = require('os');
const path = require('path');
const { chromium } = require('playwright-core');

const PROJECT_ROOT = process.env.PROJECT_ROOT || process.cwd();
const N8N_BASE_URL = (process.env.N8N_BASE_URL || 'http://localhost:5678').replace(/\/$/, '');
const SESSION_FILE = process.env.N8N_SESSION_FILE || '/tmp/n8n-session.json';
const OUT_DIR = process.env.OUT_DIR || path.join(os.tmpdir(), 'n8n-real-captures');
const CHROME_PATH =
  process.env.CHROME_PATH ||
  'C:/Program Files/Google/Chrome/Application/chrome.exe';

const IMAGES_DIR = path.join(PROJECT_ROOT, 'public', 'workflow-images');
const INDEX_FILE = path.join(PROJECT_ROOT, 'private', 'n8n-json', '_index.json');

// 1558x876 is exactly 16:9. x offset 42px = n8n left sidebar; canvas starts at y=0
// once header/logs overlays are hidden and the page viewport is 1600x913.
const CLIP = { x: 42, y: 0, width: 1558, height: 876 };
const VIEWPORT = { width: 1600, height: 913 };

const HIDE_CSS = `
  #banners, [data-test-id="banner-stack"], [data-test-id="banners-dynamic-banner"],
  .el-notification, [data-test-id="n8n-chat-hint-new_chat_sidebar"],
  [data-test-id="canvas-controls"], .vue-flow__controls,
  [data-test-id="execute-workflow-button"], [data-test-id="execute-workflow-button-trigger-icon"],
  [class*="_executionButtons"], [class*="_nodeButtonsWrapper"],
  [class*="_main-header"], [data-test-id="logs-overview"], [data-test-id="logs-panel"],
  [class*="_nodeCreatorScrim"] { display: none !important; }
`;

// Runs in the page. Removes body-level popovers. No string secrets.
const CLEAN_JS = `(() => {
  document.querySelectorAll('#banners, [data-test-id="banner-stack"]').forEach((el) => el.remove());
  document.querySelectorAll('.el-notification').forEach((el) => el.remove());
  document.querySelectorAll('[data-test-id="n8n-chat-hint-new_chat_sidebar-got-it"]').forEach((el) => el.click());
  document.querySelectorAll('[class*="_nodeCreatorScrim"]').forEach((el) => el.remove());
  const removeBodyPopoverByText = (re) => {
    const hit = [...document.querySelectorAll('h4,h3,div,span')].find(
      (el) => el.children.length === 0 && re.test((el.innerText || '').trim())
    );
    if (!hit) return;
    let n = hit;
    while (n.parentElement && n.parentElement !== document.body) n = n.parentElement;
    if (n !== document.body) n.remove();
  };
  removeBodyPopoverByText(/^Production Checklist$/i);
  removeBodyPopoverByText(/^Talk to your agents here$/i);
})();`;

function loadSession() {
  const raw = JSON.parse(fs.readFileSync(SESSION_FILE, 'utf8'));
  if (!raw.token) throw new Error('SESSION_FILE invalide: champ "token" manquant');
  return raw.token;
}

function buildJobs() {
  const index = JSON.parse(fs.readFileSync(INDEX_FILE, 'utf8'));
  const images = fs.readdirSync(IMAGES_DIR).filter((f) => f.endsWith('.png'));
  let jobs = index.map((w) => ({
    ...w,
    image: images.find((f) => f.replace(/\.png$/, '').endsWith('_' + w.id)),
  }));
  const filter = (process.argv[2] || '').toLowerCase().split('|').filter(Boolean);
  if (filter.length) {
    jobs = jobs.filter((j) =>
      filter.some((n) => j.name.toLowerCase().includes(n) || j.id.toLowerCase() === n)
    );
  }
  const missing = jobs.filter((j) => !j.image);
  if (missing.length) {
    throw new Error(
      'Image cible introuvable pour: ' + missing.map((m) => m.id + ' ' + m.name).join(', ')
    );
  }
  return jobs;
}

async function capture(page, job) {
  await page.goto(N8N_BASE_URL + '/workflow/' + job.id, {
    waitUntil: 'domcontentloaded',
    timeout: 40000,
  });
  await page.waitForSelector('.vue-flow__node', { state: 'attached', timeout: 25000 });
  await page.waitForTimeout(1600);

  await page.evaluate(CLEAN_JS);
  await page.addStyleTag({ content: HIDE_CSS });
  await page.waitForTimeout(250);
  await page.evaluate(() => document.querySelector('[data-test-id="zoom-to-fit"]')?.click());
  await page.waitForTimeout(900);

  const meta = await page.evaluate(() => {
    const box = document.querySelector('.vue-flow')?.getBoundingClientRect();
    return {
      nodes: document.querySelectorAll('.vue-flow__node').length,
      box: box ? { x: box.x, y: box.y, width: box.width, height: box.height } : null,
    };
  });
  await page.waitForTimeout(250);
  if (!meta.box || meta.box.width < 100 || meta.box.height < 100) throw new Error('canvas introuvable');

  const clip = {
    x: Math.round(meta.box.x),
    y: Math.round(meta.box.y),
    width: CLIP.width,
    height: CLIP.height,
  };
  if (clip.x + clip.width > VIEWPORT.width || clip.y + clip.height > VIEWPORT.height) {
    throw new Error('canvas trop petit: ' + JSON.stringify(meta.box));
  }

  await page.screenshot({ path: path.join(OUT_DIR, job.image), clip, animations: 'disabled' });
  return { nodes: meta.nodes, clip };
}

(async () => {
  const token = loadSession();
  const jobs = buildJobs();
  fs.mkdirSync(OUT_DIR, { recursive: true });

  const domain = new URL(N8N_BASE_URL).hostname;
  let browser;
  let context;
  let page;
  let ok = 0;
  const failures = [];

  const launch = async () => {
    browser = await chromium.launch({
      executablePath: CHROME_PATH,
      headless: true,
      args: ['--disable-gpu', '--disable-dev-shm-usage'],
    });
    context = await browser.newContext({ viewport: VIEWPORT, deviceScaleFactor: 1 });
    await context.addCookies([
      { name: 'n8n-auth', value: token, domain, path: '/', httpOnly: true, sameSite: 'Lax' },
    ]);
    page = await context.newPage();
    page.setDefaultTimeout(20000);
  };

  await launch();
  for (let i = 0; i < jobs.length; i++) {
    const job = jobs[i];
    const label = `[${i + 1}/${jobs.length}] ${job.name}`;
    try {
      let res;
      try {
        res = await capture(page, job);
      } catch (first) {
        console.error(`${label} -> nouvel essai (${first.message})`);
        await page.close().catch(() => {});
        page = await context.newPage();
        page.setDefaultTimeout(20000);
        res = await capture(page, job);
      }
      ok++;
      console.log(`${label} -> ${res.nodes} noeuds, ${res.clip.width}x${res.clip.height}`);
    } catch (e) {
      failures.push({ id: job.id, name: job.name, error: e.message });
      console.error(`${label} -> ECHEC: ${e.message}`);
      await page.close().catch(() => {});
      page = await context.newPage();
      page.setDefaultTimeout(20000);
    }
    if ((i + 1) % 14 === 0 && i + 1 < jobs.length) {
      await browser.close();
      await launch();
    }
  }

  fs.writeFileSync(path.join(OUT_DIR, '_failures.json'), JSON.stringify(failures, null, 2));
  console.log(`\nTermine: ${ok}/${jobs.length} captures, ${failures.length} echecs`);
  await browser.close();
})();
