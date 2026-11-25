import { spawn } from 'child_process';
import http from 'http';
import path from 'path';
import fs from 'fs';
import puppeteer from 'puppeteer-core';
import { SignJWT } from 'jose';
import { PrismaClient } from '@prisma/client';

const PORT = 3000;
const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const OUT_DIR = path.resolve('public/screenshots/showcase');

async function generateSessionToken(userId) {
  const secretKey = process.env.JWT_SECRET_KEY || 'tradle_super_secret_key_123!@#';
  const key = new TextEncoder().encode(secretKey);
  const payload = {
    userId,
    emailVerified: true,
    expires: new Date(Date.now() + 30 * 86400000).toISOString(),
    rememberMe: true,
  };
  return await new SignJWT(payload)
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime('30d')
    .sign(key);
}

function waitForServer(port, timeoutMs = 60000) {
  const start = Date.now();
  return new Promise((resolve, reject) => {
    const check = () => {
      const req = http.get(`http://localhost:${port}/api/exchange-rate`, () => {
        resolve();
      });
      req.on('error', () => {
        if (Date.now() - start > timeoutMs) {
          reject(new Error(`Server failed to start on port ${port}`));
        } else {
          setTimeout(check, 700);
        }
      });
    };
    check();
  });
}

async function main() {
  fs.mkdirSync(OUT_DIR, { recursive: true });

  const prisma = new PrismaClient();
  let user = await prisma.user.findFirst({
    where: { trades: { some: {} } },
    orderBy: { createdAt: 'asc' },
  });
  if (!user) {
    user = await prisma.user.findFirst({ orderBy: { createdAt: 'asc' } });
  }
  const userId = user?.id || '09d21fc6-14c6-4865-895a-efa38ac23deb';
  await prisma.$disconnect();

  console.log('Using userId for screenshots:', userId);
  console.log('Connecting to existing Next.js server on port', PORT);

  try {
    await waitForServer(PORT, 15000);
    console.log('Server ready at http://localhost:' + PORT);

    const token = await generateSessionToken(userId);
    const browser = await puppeteer.launch({
      executablePath: CHROME_PATH,
      headless: 'new',
      args: ['--no-sandbox', '--disable-setuid-sandbox'],
    });

    const pages = [
      { id: 'dashboard', path: '/dashboard' },
      { id: 'journal', path: '/dashboard/journal' },
      { id: 'analytics', path: '/dashboard/analytics' },
      { id: 'leaderboard', path: '/dashboard/leaderboard' },
      { id: 'study', path: '/dashboard/notes' },
      { id: 'playbook', path: '/dashboard/playbook' },
      { id: 'discipline', path: '/dashboard/discipline-board' },
      { id: 'csv-import', path: '/dashboard/journal', openCsv: true },
    ];

    const variants = [
      { name: 'desktop-dark', width: 1440, height: 860, theme: 'dark' },
      { name: 'desktop-light', width: 1440, height: 860, theme: 'light' },
      { name: 'mobile-dark', width: 390, height: 844, theme: 'dark' },
      { name: 'mobile-light', width: 390, height: 844, theme: 'light' },
    ];

    for (const v of variants) {
      for (const p of pages) {
        const page = await browser.newPage();
        await page.setViewport({ width: v.width, height: v.height, deviceScaleFactor: 2 });
        await page.setCookie(
          {
            name: 'tradle_session',
            value: token,
            domain: 'localhost',
            path: '/',
            httpOnly: true,
            sameSite: 'Lax',
          },
          {
            name: 'mock_tier',
            value: 'premium',
            domain: 'localhost',
            path: '/',
            sameSite: 'Lax',
          }
        );

        await page.evaluateOnNewDocument((theme) => {
          localStorage.setItem('theme', theme);
          localStorage.setItem('tradinglekha_tier', 'premium');
          localStorage.setItem('tradinglekha_active_account', 'profile_1');
          if (theme === 'dark') {
            document.documentElement.classList.add('dark');
          } else {
            document.documentElement.classList.remove('dark');
          }
        }, v.theme);

        const outFile = path.join(OUT_DIR, `${p.id}-${v.name}.png`);
        console.log(`Capturing ${p.id}-${v.name}...`);
        await page.goto(`http://localhost:${PORT}${p.path}`, {
          waitUntil: 'networkidle2',
          timeout: 45000,
        });

        await page.evaluate((theme) => {
          if (theme === 'dark') {
            document.documentElement.classList.add('dark');
            document.documentElement.style.colorScheme = 'dark';
          } else {
            document.documentElement.classList.remove('dark');
            document.documentElement.style.colorScheme = 'light';
          }
        }, v.theme);

        try {
          await page.waitForFunction(() => !document.querySelector('.animate-pulse'), { timeout: 10000 });
        } catch {}

        if (p.openCsv) {
          await page.evaluate(() => {
            const buttons = Array.from(document.querySelectorAll('button'));
            const logBtn = buttons.find((b) =>
              /log trade|import/i.test(b.textContent || '')
            );
            if (logBtn) logBtn.click();
          });
          await new Promise((r) => setTimeout(r, 800));
          await page.evaluate(() => {
            const buttons = Array.from(document.querySelectorAll('button'));
            const csvTab = buttons.find((b) =>
              /csv|import/i.test(b.textContent || '')
            );
            if (csvTab) csvTab.click();
          });
        }

        await new Promise((r) => setTimeout(r, 1500));
        await page.screenshot({ path: outFile });
        await page.close();
      }
    }

    await browser.close();
    console.log('All showcase screenshots captured!');
  } finally {
    // Do not kill the user's running dev server on port 3000
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
