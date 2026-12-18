import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { chromium } from 'playwright';

const ROOT_DIR = path.resolve('.');
const PAGES = [
  '/index.html',
  '/pages/pizza.html',
  '/pages/ueber-jan.html',
  '/pages/ablauf.html',
  '/pages/impressum.html',
  '/pages/datenschutz.html',
];

const VIEWPORTS = [
  { name: 'mobile-short', width: 375, height: 667 },
  { name: 'mobile-standard', width: 390, height: 844 },
  { name: 'desktop', width: 1280, height: 800 },
];

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.xml': 'application/xml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
};

function startStaticServer() {
  return new Promise((resolve, reject) => {
    const server = http.createServer((req, res) => {
      const requestPath = decodeURIComponent((req.url || '/').split('?')[0]);
      const relativePath = requestPath === '/' ? 'index.html' : requestPath.replace(/^\/+/, '');
      const fullPath = path.resolve(ROOT_DIR, relativePath);

      if (!fullPath.startsWith(ROOT_DIR + path.sep) && fullPath !== ROOT_DIR) {
        res.writeHead(403);
        res.end('Forbidden');
        return;
      }

      if (!fs.existsSync(fullPath) || fs.statSync(fullPath).isDirectory()) {
        res.writeHead(404);
        res.end('Not found');
        return;
      }

      const ext = path.extname(fullPath).toLowerCase();
      res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' });
      fs.createReadStream(fullPath).pipe(res);
    });

    server.on('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const address = server.address();
      resolve({ server, baseUrl: `http://127.0.0.1:${address.port}` });
    });
  });
}

function resolveBrowserExecutable() {
  const candidates = [
    process.env.CHROME_PATH,
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
  ].filter(Boolean);

  return candidates.find((candidate) => fs.existsSync(candidate));
}

async function verifyInternalLinks(page, baseUrl) {
  const hrefs = await page.$$eval('a[href]', (anchors) =>
    anchors
      .map((anchor) => anchor.getAttribute('href'))
      .filter(
        (href) =>
          href &&
          !href.startsWith('http') &&
          !href.startsWith('mailto:') &&
          !href.startsWith('tel:') &&
          !href.startsWith('#')
      )
  );

  for (const href of hrefs) {
    const resolved = new URL(href, page.url());
    resolved.hash = '';
    const response = await page.request.get(resolved.toString());
    assert.equal(
      response.status(),
      200,
      `Broken internal link "${href}" on ${page.url()} -> ${resolved.toString()}`
    );
    assert.ok(resolved.toString().startsWith(baseUrl));
  }
}

async function run() {
  const { server, baseUrl } = await startStaticServer();
  const executablePath = resolveBrowserExecutable();
  const browser = await chromium.launch({
    headless: true,
    ...(executablePath ? { executablePath } : {}),
  });

  const screenshotDir = process.env.SCREENSHOT_DIR || '';
  if (screenshotDir) {
    fs.mkdirSync(screenshotDir, { recursive: true });
  }

  let passedChecks = 0;

  try {
    const context = await browser.newContext();
    const page = await context.newPage();

    const consoleErrors = [];
    const pageErrors = [];
    const failedResponses = [];

    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(`${page.url()}: ${msg.text()}`);
    });
    page.on('pageerror', (err) => {
      pageErrors.push(`${page.url()}: ${err.message}`);
    });
    page.on('response', (res) => {
      if (res.url().startsWith(baseUrl) && res.status() >= 400) {
        failedResponses.push(`${res.status()} ${res.url()}`);
      }
    });

    const expectedYear = String(new Date().getFullYear());

    for (const viewport of VIEWPORTS) {
      await page.setViewportSize({ width: viewport.width, height: viewport.height });

      for (const route of PAGES) {
        const targetUrl = `${baseUrl}${route}`;
        const response = await page.goto(targetUrl, { waitUntil: 'networkidle' });
        assert.equal(response?.status(), 200, `Failed to load ${route}`);

        // Scroll lazy-loaded images into view and verify every image loads properly
        const imgCount = await page.locator('img').count();
        for (let i = 0; i < imgCount; i += 1) {
          await page.locator('img').nth(i).scrollIntoViewIfNeeded();
        }
        await page.evaluate(async () => {
          const imgs = Array.from(document.querySelectorAll('img'));
          await Promise.all(
            imgs.map((img) =>
              img.complete
                ? Promise.resolve()
                : new Promise((resolve) => {
                    img.addEventListener('load', resolve, { once: true });
                    img.addEventListener('error', resolve, { once: true });
                  })
            )
          );
        });
        await page.evaluate(() => window.scrollTo(0, 0));

        const brokenImages = await page.$$eval('img', (imgs) =>
          imgs
            .filter((img) => !img.complete || img.naturalWidth === 0)
            .map((img) => img.getAttribute('src'))
        );
        assert.deepEqual(brokenImages, [], `Broken images on ${route}: ${brokenImages.join(', ')}`);

        // Verify no horizontal overflow
        const overflow = await page.evaluate(() => ({
          scrollWidth: document.documentElement.scrollWidth,
          clientWidth: document.documentElement.clientWidth,
        }));
        assert.ok(
          overflow.scrollWidth <= overflow.clientWidth,
          `Horizontal overflow on ${route} (${viewport.name}): ${overflow.scrollWidth} > ${overflow.clientWidth}`
        );

        // Verify dynamic footer year
        const yearText = await page.locator('.year').first().textContent();
        assert.equal(yearText?.trim(), expectedYear, `Year mismatch on ${route}`);

        // Verify internal links and footer Instagram profile on desktop pass
        if (viewport.name === 'desktop') {
          await verifyInternalLinks(page, baseUrl);
          const instaHref = await page.locator('.instagram-link').getAttribute('href');
          assert.equal(
            instaHref,
            'https://www.instagram.com/teigtraumtuebingen',
            `Unexpected Instagram href on ${route}`
          );
          const canonicalHref = await page.locator('link[rel="canonical"]').getAttribute('href');
          assert.ok(
            canonicalHref?.startsWith('https://teigtraum-tuebingen.de/'),
            `Missing canonical URL on ${route}`
          );
        }

        if (screenshotDir) {
          const slug = route.replace(/^\/|\/$/g, '').replace(/[/.]/g, '-');
          await page.screenshot({
            path: path.join(screenshotDir, `${slug}--${viewport.name}.png`),
            fullPage: false,
          });
        }

        passedChecks += 1;
      }
    }

    // Interactive checks on desktop index.html
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto(`${baseUrl}/index.html`, { waitUntil: 'networkidle' });

    // 1. FAQ details toggle
    const firstFaq = page.locator('.faq-list details').first();
    assert.equal(await firstFaq.getAttribute('open'), null);
    await firstFaq.locator('summary').click();
    assert.notEqual(await firstFaq.getAttribute('open'), null, 'FAQ item did not open');

    // 2. Inquiry form validation (missing email and phone)
    await page.fill('#name', 'Max Mustermann');
    await page.fill('#date', '2027-06-15');
    await page.fill('#location', '72070 Tübingen');
    await page.selectOption('#guests', '25–30');
    await page.click('.submit-button');

    const emailValidationMsg = await page.locator('#email').evaluate((el) => el.validationMessage);
    assert.ok(
      emailValidationMsg.includes('E-Mail-Adresse oder Telefonnummer'),
      `Expected missing-contact validation message, got "${emailValidationMsg}"`
    );
    assert.equal(await page.locator('#form-result').isHidden(), true);

    // 3. Inquiry form submission with valid email (mock location.href navigation safely)
    await page.fill('#email', 'max@beispiel.de');
    await page.evaluate(() => {
      const form = document.querySelector('#inquiry-form');
      form?.addEventListener('submit', () => {
        // Prevent OS mail client popup during headless test
      });
    });

    await page.route('**/*', (route) => route.continue());
    await page.click('.submit-button');

    await page.waitForFunction(() => {
      const el = document.querySelector('#form-result');
      return el && !el.hidden && el.textContent.trim().length > 0;
    });
    const resultText = await page.locator('#form-result').textContent();
    assert.ok(resultText?.includes('Mailprogramm'), 'Form result message not shown');

    if (screenshotDir) {
      await page.locator('#anfrage').scrollIntoViewIfNeeded();
      await page.screenshot({
        path: path.join(screenshotDir, 'index-html--form-submitted--desktop.png'),
        fullPage: false,
      });
    }

    // 4. Verify robots.txt and sitemap.xml exist and serve cleanly
    const robotsRes = await page.request.get(`${baseUrl}/robots.txt`);
    assert.equal(robotsRes.status(), 200, 'robots.txt missing');
    const robotsBody = await robotsRes.text();
    assert.ok(robotsBody.includes('https://teigtraum-tuebingen.de/sitemap.xml'));

    const sitemapRes = await page.request.get(`${baseUrl}/sitemap.xml`);
    assert.equal(sitemapRes.status(), 200, 'sitemap.xml missing');
    const sitemapBody = await sitemapRes.text();
    assert.ok(sitemapBody.includes('https://teigtraum-tuebingen.de/pages/pizza.html'));

    passedChecks += 5;

    assert.deepEqual(consoleErrors, [], `Console errors: ${consoleErrors.join('; ')}`);
    assert.deepEqual(pageErrors, [], `Page errors: ${pageErrors.join('; ')}`);
    assert.deepEqual(failedResponses, [], `Failed HTTP responses: ${failedResponses.join('; ')}`);

    console.log(`All ${passedChecks} E2E viewport, link, and interaction checks passed.`);
  } finally {
    await browser.close();
    server.close();
  }
}

run().catch((error) => {
  console.error(error);
  process.exit(1);
});
