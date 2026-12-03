/**
 * n8n Capture Helpers
 * ===================
 * Save REAL n8n canvas screenshots for FlowMarket. NO secrets are stored in
 * this repository. Everything sensitive is read at runtime from temp files /
 * environment variables.
 *
 * Hard requirements (checked, nothing is published raw):
 *   - private/n8n-json/_index.json  -> array of {id,name}. GITIGNORED. The raw
 *     n8n workflow JSON (which contains real keys/secrets) stays in
 *     private/n8n-json/ and is NEVER committed.
 *   - public/workflow-images/*.png  -> existing filenames; captures reuse the
 *     exact same names, nothing is added or removed.
 *
 * Files:
 *   make-session.cjs        Run INSIDE the n8n container. Generates a temporary
 *                           `n8n-auth` session cookie (no password change, no
 *                           secret in output) -> N8N_SESSION_FILE.
 *   capture-all-real.cjs    Open each workflow in headless Chromium, hide
 *                           overlays, "Zoom to Fit", screenshot 1558x876 (16:9)
 *                           canvas -> OUT_DIR, same PNG name.
 *   verify-copy-captures.cjs Validate (PNG signature, 1558x876, same name, no
 *                           failures, count) then copy into public/workflow-images.
 *   verify-site.cjs         HTTP checks: gallery, 56 cards, images 200
 *                           image/png, byte-identical (MD5), detail page.
 *
 * Dependencies:
 *   - Node 18+
 *   - `playwright-core` resolvable (e.g. `npm i playwright-core`, or NODE_PATH)
 *   - a Chromium/Chrome executable (CHROME_PATH)
 *   - PowerShell not required; pure Node.
 *
 * Quickstart (Windows / n8n in Docker):
 *
 *   # 1. Temporary session (inside container; writes OUTSIDE the repo):
 *   docker cp scripts/n8n-capture/make-session.cjs n8n-docker-n8n-1:/tmp/make-session.cjs
 *   docker exec n8n-docker-n8n-1 node /tmp/make-session.cjs   # writes /tmp/n8n-session.json in container
 *   docker cp n8n-docker-n8n-1:/tmp/n8n-session.json /tmp/n8n-session.json  # host temp, NOT repo
 *
 *   # 2. Capture (host). Requires playwright-core; NOT run inside next build:
 *   PROJECT_ROOT=$PWD \
 *   N8N_BASE_URL=http://localhost:5678 \
 *   N8N_SESSION_FILE=/tmp/n8n-session.json \
 *   OUT_DIR=/tmp/n8n-real-captures \
 *   CHROME_PATH="C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe" \
 *   node scripts/n8n-capture/capture-all-real.cjs
 *
 *   # 3. Verify + copy (refuses to copy on any mismatch):
 *   SRC=/tmp/n8n-real-captures \
 *   DEST=$PWD/public/workflow-images \
 *   node scripts/n8n-capture/verify-copy-captures.cjs
 *
 *   # 4. Rebuild + serve + verify site:
 *   npm run build && npx next start -p 3001
 *   BASE=http://localhost:3001 PUBLIC_DIR=$PWD/public SLUG=/workflows/agent-navigateur-dry-run \
 *   node scripts/n8n-capture/verify-site.cjs
 *
 * Cleanup (temp, NOT repo):
 *   rm -rf /tmp/n8n-real-captures /tmp/n8n-session.json /tmp/make-session.cjs
 *
 * Git: only `public/workflow-images/*.png` + `scripts/n8n-capture/` are
 * committed. `private/` and temp tokens are gitignored / outside the repo.
 */
