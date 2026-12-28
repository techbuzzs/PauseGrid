import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';

const DIST_DIR = path.resolve('dist');
const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.webmanifest': 'application/manifest+json',
  '.woff2': 'font/woff2',
};

const GAME_BUTTON_IDS = [
  'btn-play-crossword',
  'btn-play-sudoku',
  'btn-play-word-search',
  'btn-play-nonogram',
  'btn-play-wordie',
  'btn-play-word-nest',
  'btn-play-block-puzzle',
  'btn-play-bubble-shooter',
  'btn-play-2048',
  'btn-play-minesweeper',
  'btn-play-memory-match',
  'btn-play-solitaire',
  'btn-play-copter',
  'btn-play-dots-boxes',
  'btn-play-egg-catch',
  'btn-play-color-sort',
  'btn-play-ludo',
];

function startServer() {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const reqUrl = (req.url || '/').split('?')[0];
      let filePath = path.join(DIST_DIR, reqUrl === '/' ? 'index.html' : reqUrl);
      if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
        filePath = path.join(DIST_DIR, 'index.html');
      }
      const ext = path.extname(filePath);
      res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
      fs.createReadStream(filePath).pipe(res);
    });
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      resolve({ server, url: `http://127.0.0.1:${addr.port}` });
    });
  });
}

async function run() {
  const { server, url } = await startServer();
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  const errors = [];

  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      const text = msg.text();
      // Ignore harmless offline SW registration noise in ephemeral http smoke test
      if (!text.includes('service worker') && !text.includes('sw.js')) {
        errors.push(`console.error: ${text}`);
      }
    }
  });
  page.on('pageerror', (err) => {
    errors.push(`pageerror: ${err.message}`);
  });

  try {
    await page.goto(url, { waitUntil: 'networkidle' });
    await page.waitForSelector('#btn-play-crossword', { timeout: 10000 });

    for (const btnId of GAME_BUTTON_IDS) {
      await page.locator(`#${btnId}`).scrollIntoViewIfNeeded();
      await page.locator(`#${btnId}`).click();
      // Wait for lazy chunk + TopBar back button to appear
      await page.waitForSelector('.top-bar .icon-btn, button[aria-label*="Back"], button[aria-label*="back"]', {
        timeout: 10000,
      });
      await page.waitForTimeout(150);
      await page.locator('button[aria-label*="Back"], button[aria-label*="back"]').first().click();
      await page.waitForSelector('#btn-play-crossword', { timeout: 10000 });
    }

    if (errors.length > 0) {
      console.error('Smoke test failed with errors:\n' + errors.join('\n'));
      process.exitCode = 1;
    } else {
      console.log(`PASS: Opened all ${GAME_BUTTON_IDS.length} PauseGrid games with 0 runtime errors.`);
    }
  } finally {
    await browser.close();
    server.close();
  }
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
