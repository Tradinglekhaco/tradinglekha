import { spawn } from 'child_process';
import http from 'http';
import path from 'path';
import fs from 'fs';
import puppeteer from 'puppeteer-core';
import { SignJWT } from 'jose';

const PORT = 3005;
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
    stdio: 'inherit',
    cwd: process.cwd()
  });

  try {
    await waitForServer(PORT);
    console.log('Next.js server is ready at http://localhost:' + PORT);

    const token = await generateSessionToken(USER_ID);
    console.log('Generated session token for user', USER_ID);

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

    // Populate localStorage on every page before scripts run
    await page.evaluateOnNewDocument(() => {
      document.documentElement.classList.add('dark');
      localStorage.setItem('theme', 'dark');
      localStorage.setItem('tradinglekha_currency', 'USD');
      localStorage.setItem('tradinglekha_active_account', 'profile_1');
    });

    // Helper to capture a page
    async function capture(urlPath, filename, actionBefore = null, extraWait = 3000) {
      console.log(`Navigating to http://localhost:${PORT}${urlPath}...`);
      await page.goto(`http://localhost:${PORT}${urlPath}`, {
        waitUntil: 'networkidle2',
        timeout: 40000
      });

      await new Promise(r => setTimeout(r, extraWait));

      if (actionBefore) {
        await actionBefore(page);
        await new Promise(r => setTimeout(r, 1500));
      }

      const outPath = path.join(OUTPUT_DIR, filename);
      await page.screenshot({ path: outPath, type: 'png' });
      console.log(`Saved screenshot: ${outPath}`);
    }

    // 1. Discipline Board
    console.log('Capturing Discipline Board...');
    await capture('/dashboard/discipline-board', 'discipline-board.png', null, 8000);

    // 2. Trade Logs / Journal
    console.log('Capturing Trade Logs...');
    await capture('/dashboard/journal', 'trade-logs.png', null, 7000);

    // 3. Calendar View
    console.log('Capturing Calendar View...');
    await capture('/dashboard/calendar', 'calendar-view.png', null, 4000);

    // 4. Analytics View
    console.log('Capturing Analytics View...');
    await capture('/dashboard/analytics', 'analytics-view.png', null, 5000);

    // 5. Playbook View
    console.log('Capturing Playbook View...');
    await capture('/dashboard/playbook', 'playbook-view.png', null, 4000);

    // 6. CSV Import Modal
    console.log('Capturing CSV Import Modal...');
    await capture('/dashboard/journal', 'csv-import.png', async (p) => {
      try {
        await p.evaluate(() => {
          // Find the "+ Log Trade" button in the bottom-left sidebar
          const sidebarBtn = Array.from(document.querySelectorAll('button')).find(
            b => b.textContent?.trim().includes('Log Trade')
          );
          if (sidebarBtn) {
            sidebarBtn.click();
          } else {
            const newEntryBtn = Array.from(document.querySelectorAll('button')).find(
              b => b.textContent?.trim().includes('New Entry')
            );
            if (newEntryBtn) newEntryBtn.click();
          }
        });
        await new Promise(r => setTimeout(r, 1500));
        await p.evaluate(() => {
          // Switch to "CSV File Import" tab in modal
          const buttons = Array.from(document.querySelectorAll('button'));
          const csvBtn = buttons.find(b => b.textContent?.includes('CSV File Import') || b.textContent?.includes('CSV'));
          if (csvBtn) csvBtn.click();
        });
        await new Promise(r => setTimeout(r, 1000));
      } catch (err) {
        console.warn('Could not open CSV modal:', err);
      }
    }, 4000);

    console.log('All screenshots captured successfully!');
    await browser.close();
  } finally {
    console.log('Terminating Next.js server...');
    if (process.platform === 'win32') {
      spawn('taskkill', ['/pid', String(nextServer.pid), '/f', '/t']);
    } else {
      nextServer.kill('SIGINT');
    }
  }
}

main().catch(err => {
  console.error('Screenshot capture failed:', err);
  process.exit(1);
});
