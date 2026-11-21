import { spawn } from 'child_process';
import http from 'http';
import path from 'path';
import fs from 'fs';
import puppeteer from 'puppeteer-core';
import { SignJWT } from 'jose';

const PORT = 3014;
const USER_ID = '09d21fc6-14c6-4865-895a-efa38ac23deb';
const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';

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
      const req = http.get(`http://localhost:${port}/`, () => {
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

    // Capture Dark Mode
    {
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

      console.log('Navigating to Discipline Board (Dark)...');
      await page.goto(`http://localhost:${PORT}/dashboard/discipline-board`, { waitUntil: 'networkidle2', timeout: 35000 });
      try {
        await page.waitForFunction(() => !document.querySelector('.animate-pulse'), { timeout: 12000 });
      } catch {
        console.warn('Timeout waiting for .animate-pulse to clear');
      }
      await new Promise(r => setTimeout(r, 2500));

      const darkPath1 = path.resolve('public/screenshots/real/discipline-board.png');
      const darkPath2 = path.resolve('public/images/discipline-board-dark.png');
      const darkPath3 = path.resolve('public/images/dashboard-dark.png');

      await page.screenshot({ path: darkPath1 });
      fs.copyFileSync(darkPath1, darkPath2);
      fs.copyFileSync(darkPath1, darkPath3);
      console.log('Saved dark mode discipline board screenshots');
      await page.close();
    }

    // Capture Light Mode
    {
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
        document.documentElement.classList.remove('dark');
        localStorage.setItem('theme', 'light');
        localStorage.setItem('tradinglekha_currency', 'USD');
        localStorage.setItem('tradinglekha_active_account', 'profile_1');
      });

      console.log('Navigating to Discipline Board (Light)...');
      await page.goto(`http://localhost:${PORT}/dashboard/discipline-board`, { waitUntil: 'networkidle2', timeout: 35000 });
      try {
        await page.waitForFunction(() => !document.querySelector('.animate-pulse'), { timeout: 12000 });
      } catch {
        console.warn('Timeout waiting for .animate-pulse to clear');
      }
      await new Promise(r => setTimeout(r, 2500));

      const lightPath1 = path.resolve('public/images/discipline-board-light.png');
      const lightPath2 = path.resolve('public/images/dashboard-light.png');

      await page.screenshot({ path: lightPath1 });
      fs.copyFileSync(lightPath1, lightPath2);
      console.log('Saved light mode discipline board screenshots');
      await page.close();
    }

    await browser.close();
    console.log('All discipline board screenshots captured successfully!');
  } finally {
    spawn('taskkill', ['/pid', String(nextServer.pid), '/f', '/t']);
  }
}

main().catch(err => {
  console.error('Failed:', err);
  process.exit(1);
});
