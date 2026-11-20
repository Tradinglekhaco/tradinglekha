import { spawn } from 'child_process';
import http from 'http';
import puppeteer from 'puppeteer-core';
import { SignJWT } from 'jose';

const PORT = 3008;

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
  const secretKey = process.env.JWT_SECRET_KEY || 'tradle_super_secret_key_123!@#';
  const key = new TextEncoder().encode(secretKey);
  const token = await new SignJWT({
    userId: '09d21fc6-14c6-4865-895a-efa38ac23deb',
    expires: new Date(Date.now() + 86400000).toISOString(),
    rememberMe: true
  }).setProtectedHeader({ alg: 'HS256' }).setIssuedAt().setExpirationTime('30d').sign(key);

  console.log('Starting Next server on', PORT);
  const nextServer = spawn('npx', ['next', 'start', '-p', String(PORT)], {
    shell: true,
    stdio: 'ignore',
    cwd: process.cwd()
  });

  try {
    await waitForServer(PORT);
    console.log('Server ready!');

    const browser = await puppeteer.launch({
      executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
      headless: 'new',
      defaultViewport: { width: 1920, height: 1080, deviceScaleFactor: 2 },
      args: ['--no-sandbox']
    });

    const page = await browser.newPage();
    await page.setCookie({
      name: 'tradle_session',
      value: token,
      domain: 'localhost',
      path: '/',
      httpOnly: true
    });

    page.on('console', msg => console.log('PAGE LOG:', msg.type(), msg.text()));
    page.on('pageerror', err => console.log('PAGE ERROR:', err.message));
    page.on('response', res => {
      if (res.url().includes('/api/')) console.log('API RESPONSE:', res.status(), res.url());
    });

    await page.goto(`http://localhost:${PORT}/dashboard/discipline-board`, {
      waitUntil: 'networkidle2',
      timeout: 30000
    });

    await new Promise(r => setTimeout(r, 6000));
    await page.screenshot({ path: 'public/screenshots/real/discipline-board.png' });
    console.log('Screenshot saved!');

    await browser.close();
  } finally {
    spawn('taskkill', ['/pid', String(nextServer.pid), '/f', '/t']);
  }
}

main().catch(console.error);
