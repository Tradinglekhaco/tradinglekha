import { spawn } from 'child_process';
import http from 'http';
import path from 'path';
import fs from 'fs';
import puppeteer from 'puppeteer-core';
import { SignJWT } from 'jose';

const PORT = 3012;
const USER_ID = '09d21fc6-14c6-4865-895a-efa38ac23deb'; // Vivek Verma (Admin, Premium)
const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const OUTPUT_DIR = path.resolve('public/screenshots/real');

if (!fs.existsSync(OUTPUT_DIR)) {
  fs.mkdirSync(OUTPUT_DIR, { recursive: true });
}

async function generateSessionToken(userId) {
  const secretKey = process.env.JWT_SECRET_KEY || 'tradle_super_secret_key_123!@#';
  const key = new TextEncoder().encode(secretKey);
  const payload = {
    userId,
    expires: new Date(Date.now() + 30 * 86400000).toISOString(),
    rememberMe: true
  };
  return await new SignJWT(payload)
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime('30d')
    .sign(key);
}

function waitForServer(port, timeoutMs = 45000) {
  const start = Date.now();
  return new Promise((resolve, reject) => {
    const check = () => {
      const req = http.get(`http://localhost:${port}/`, (res) => {
        resolve();
      });
      req.on('error', () => {
        if (Date.now() - start > timeoutMs) {
          reject(new Error(`Server failed to start on port ${port} within ${timeoutMs}ms`));
        } else {
          setTimeout(check, 500);
        }
      });
    };
    check();
  });
}

async function main() {
  console.log('1. Starting Next.js production server on port', PORT, '...');
  const nextServer = spawn('npx', ['next', 'start', '-p', String(PORT)], {
    shell: true,
    stdio: 'ignore',
    cwd: process.cwd()
  });

  try {
    await waitForServer(PORT);
    console.log('Next.js server is ready at http://localhost:' + PORT);

    const token = await generateSessionToken(USER_ID);

    console.log('2. Launching Chrome...');
    const browser = await puppeteer.launch({
      executablePath: CHROME_PATH,
      headless: 'new',
      defaultViewport: {
        width: 1920,
        height: 1080,
        deviceScaleFactor: 2
      },
      args: ['--no-sandbox', '--disable-setuid-sandbox', '--start-maximized']
    });

    const page = await browser.newPage();
    await page.setCookie({
      name: 'tradle_session',
      value: token,
      domain: 'localhost',
      path: '/',
      httpOnly: true,
      sameSite: 'Lax'
    });

    await page.evaluateOnNewDocument(() => {
      document.documentElement.classList.add('dark');
      localStorage.setItem('theme', 'dark');
      localStorage.setItem('tradinglekha_currency', 'USD');
      localStorage.setItem('tradinglekha_active_account', 'profile_1');
    });

    // 1. Capture Discipline Board
    console.log('Navigating to Discipline Board...');
    await page.goto(`http://localhost:${PORT}/dashboard/discipline-board`, { waitUntil: 'networkidle2', timeout: 35000 });
    try {
      console.log('Waiting for skeleton to resolve...');
      await page.waitForFunction(() => !document.querySelector('.animate-pulse'), { timeout: 12000 });
    } catch {
      console.warn('Timed out waiting for .animate-pulse to clear, proceeding...');
    }
    await new Promise(r => setTimeout(r, 2000));
    await page.screenshot({ path: path.join(OUTPUT_DIR, 'discipline-board.png') });
    console.log('Saved discipline-board.png');

    // 2. Capture CSV Import Modal
    console.log('Navigating to Journal to capture CSV modal...');
    await page.goto(`http://localhost:${PORT}/dashboard/journal`, { waitUntil: 'networkidle2', timeout: 35000 });
    await new Promise(r => setTimeout(r, 2000));

    // Open Modal
    await page.evaluate(() => {
      const btn = Array.from(document.querySelectorAll('button')).find(b => b.textContent?.trim().includes('New Entry'));
      if (btn) btn.click();
    });
    await new Promise(r => setTimeout(r, 1500));

    // Click CSV File Import tab in modal
    await page.evaluate(() => {
      const tabs = Array.from(document.querySelectorAll('button'));
      const csvBtn = tabs.find(b => b.textContent?.includes('CSV File Import'));
      if (csvBtn) csvBtn.click();
    });
    await new Promise(r => setTimeout(r, 1500));
    await page.screenshot({ path: path.join(OUTPUT_DIR, 'csv-import.png') });
    console.log('Saved csv-import.png');

    await browser.close();
    console.log('Screenshots complete!');
  } finally {
    spawn('taskkill', ['/pid', String(nextServer.pid), '/f', '/t']);
  }
}

main().catch(err => {
  console.error('Failed:', err);
  process.exit(1);
});
