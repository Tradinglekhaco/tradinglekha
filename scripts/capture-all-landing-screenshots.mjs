import { spawn } from 'child_process';
import http from 'http';
import path from 'path';
import fs from 'fs';
import puppeteer from 'puppeteer-core';
import { SignJWT } from 'jose';

const PORT = 3020;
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
  console.log('Starting Next.js server on port', PORT);
  const nextServer = spawn('npx', ['next', 'start', '-p', String(PORT)], {
    shell: true,
    stdio: 'ignore',
    cwd: process.cwd()
  });

  try {
    await waitForServer(PORT);
    console.log('Next.js server is ready at http://localhost:' + PORT);

    const token = await generateSessionToken(USER_ID);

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

    // 1. Capture Dashboard Dark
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

      console.log('Navigating to Dashboard (Dark)...');
      await page.goto(`http://localhost:${PORT}/dashboard`, { waitUntil: 'networkidle2', timeout: 35000 });
      try {
        await page.waitForFunction(() => !document.querySelector('.animate-pulse'), { timeout: 12000 });
      } catch {}
      await new Promise(r => setTimeout(r, 2000));
      await page.screenshot({ path: path.resolve('public/images/dashboard-dark.png') });
      console.log('Saved dashboard-dark.png');
      await page.close();
    }

    // 2. Capture Dashboard Light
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

      console.log('Navigating to Dashboard (Light)...');
      await page.goto(`http://localhost:${PORT}/dashboard`, { waitUntil: 'networkidle2', timeout: 35000 });
      try {
        await page.waitForFunction(() => !document.querySelector('.animate-pulse'), { timeout: 12000 });
      } catch {}
      await new Promise(r => setTimeout(r, 2000));
      await page.screenshot({ path: path.resolve('public/images/dashboard-light.png') });
      console.log('Saved dashboard-light.png');
      await page.close();
    }

    // 3. Capture Discipline Board Dark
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
      } catch {}
      await new Promise(r => setTimeout(r, 2000));
      await page.screenshot({ path: path.resolve('public/screenshots/real/discipline-board.png') });
      fs.copyFileSync(path.resolve('public/screenshots/real/discipline-board.png'), path.resolve('public/images/discipline-board-dark.png'));
      console.log('Saved discipline-board-dark.png');
      await page.close();
    }

    // 4. Capture Discipline Board Light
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
      } catch {}
      await new Promise(r => setTimeout(r, 2000));
      await page.screenshot({ path: path.resolve('public/images/discipline-board-light.png') });
      console.log('Saved discipline-board-light.png');
      await page.close();
    }

    await browser.close();
    console.log('All screenshots ready!');
  } finally {
    spawn('taskkill', ['/pid', String(nextServer.pid), '/f', '/t']);
  }
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
