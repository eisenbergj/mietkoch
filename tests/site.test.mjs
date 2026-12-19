import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { chromium } from 'playwright';

const ROOT_DIR = path.resolve('.');
const PLAIN_PAGES = [
  '/index.html',
  '/pages/tasting.html',
  '/pages/ueber-jan.html',
  '/pages/ablauf.html',
  '/pages/impressum.html',
  '/pages/datenschutz.html',
  '/en/index.html',
  '/en/tasting.html',
  '/en/about.html',
  '/en/process.html',
  '/en/imprint.html',
  '/en/privacy.html',
];
const CLEAN_PAGES = [
  '/',
  '/tasting',
  '/about',
  '/ablauf',
  '/impressum',
  '/datenschutz',
  '/en/',
  '/en/tasting',
  '/en/about',
  '/en/process',
  '/en/imprint',
  '/en/privacy',
];

const REWRITE_ROUTES = {
  '/': 'index.html',
  '/index.html': 'index.html',
  '/tasting': 'pages/tasting.html',
  '/tasting/': 'pages/tasting.html',
  '/about': 'pages/ueber-jan.html',
  '/about/': 'pages/ueber-jan.html',
  '/ablauf': 'pages/ablauf.html',
  '/ablauf/': 'pages/ablauf.html',
  '/impressum': 'pages/impressum.html',
  '/impressum/': 'pages/impressum.html',
  '/datenschutz': 'pages/datenschutz.html',
  '/datenschutz/': 'pages/datenschutz.html',
  '/en/': 'en/index.html',
  '/en/tasting': 'en/tasting.html',
  '/en/about': 'en/about.html',
  '/en/process': 'en/process.html',
  '/en/imprint': 'en/imprint.html',
  '/en/privacy': 'en/privacy.html',
};

const REDIRECT_ROUTES = {
  '/catering': '/',
  '/catering/': '/',
  '/catering_en': '/en/',
  '/catering_en/': '/en/',
  '/tasting_en': '/en/tasting',
  '/tasting_en/': '/en/tasting',
  '/about_en': '/en/about',
  '/about_en/': '/en/about',
  '/index_en.html': '/en/',
  '/impressum_en.html': '/en/imprint',
  '/datenschutz_en.html': '/en/privacy',
  '/rezepte': '/#pizzen',
  '/rezepte/': '/#pizzen',
  '/recipes': '/#pizzen',
  '/recipes/': '/#pizzen',
  '/ueber-jan': '/about',
  '/ueber-jan/': '/about',
  '/impressum.html': '/impressum',
  '/datenschutz.html': '/datenschutz',
  '/pages/tasting.html': '/tasting',
  '/pages/ueber-jan.html': '/about',
  '/pages/ablauf.html': '/ablauf',
  '/pages/impressum.html': '/impressum',
  '/pages/datenschutz.html': '/datenschutz',
  '/pages/pizza.html': '/#pizzen',
  '/en': '/en/',
  '/en/index.html': '/en/',
  '/en/tasting.html': '/en/tasting',
  '/en/about.html': '/en/about',
  '/en/process.html': '/en/process',
  '/en/imprint.html': '/en/imprint',
  '/en/privacy.html': '/en/privacy',
  '/en/tasting/': '/en/tasting',
  '/en/about/': '/en/about',
  '/en/process/': '/en/process',
  '/en/imprint/': '/en/imprint',
  '/en/privacy/': '/en/privacy',
};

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

function startStaticServer({ useRewrites = false } = {}) {
  return new Promise((resolve, reject) => {
    const server = http.createServer((req, res) => {
      const requestPath = decodeURIComponent((req.url || '/').split('?')[0]);
      if (useRewrites && REDIRECT_ROUTES[requestPath]) {
        res.writeHead(301, { Location: REDIRECT_ROUTES[requestPath] });
        res.end();
        return;
      }

      const mappedPath = useRewrites ? REWRITE_ROUTES[requestPath] : null;
      const defaultPath = requestPath === '/' ? 'index.html' : requestPath.replace(/^\/+/, '');
      const relativePath = mappedPath || defaultPath;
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
  const { server: plainServer, baseUrl: plainUrl } = await startStaticServer({
    useRewrites: false,
  });
  const { server: apacheServer, baseUrl } = await startStaticServer({ useRewrites: true });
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
    let expectingFormspreeError = false;

    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        const text = msg.text();
        if (expectingFormspreeError && text.includes('status of 500')) return;
        consoleErrors.push(`${page.url()}: ${text}`);
      }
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

      for (const route of PLAIN_PAGES) {
        const targetUrl = `${plainUrl}${route}`;
        const response = await page.goto(targetUrl, { waitUntil: 'networkidle' });
        assert.equal(response?.status(), 200, `Failed to load ${route} on plain static server`);

        if (viewport.name === 'desktop') {
          await verifyInternalLinks(page, plainUrl);
        }
      }

      for (const route of CLEAN_PAGES) {
        const targetUrl = `${baseUrl}${route}`;
        const response = await page.goto(targetUrl, { waitUntil: 'networkidle' });
        assert.equal(response?.status(), 200, `Failed to load ${route}`);

        // Scroll visible lazy-loaded images into view and verify every image loads properly
        const imgCount = await page.locator('img').count();
        for (let i = 0; i < imgCount; i += 1) {
          const imgLoc = page.locator('img').nth(i);
          if (await imgLoc.isVisible()) {
            await imgLoc.scrollIntoViewIfNeeded();
          }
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

        // Verify internal links, footer links, and canonical on desktop pass
        if (viewport.name === 'desktop') {
          await verifyInternalLinks(page, baseUrl);
          const instaHref = await page.locator('.instagram-link').getAttribute('href');
          assert.equal(
            instaHref,
            'https://www.instagram.com/teigtraumtuebingen',
            `Unexpected Instagram href on ${route}`
          );
          const mapsHref = await page.locator('.maps-link').getAttribute('href');
          assert.equal(
            mapsHref,
            'https://share.google/AB7trjV4m7XwUGfRn',
            `Unexpected Google Maps href on ${route}`
          );
          const canonicalHref = await page.locator('link[rel="canonical"]').getAttribute('href');
          assert.ok(
            canonicalHref?.startsWith('https://teigtraum-tuebingen.de/'),
            `Missing canonical URL on ${route}`
          );
        }

        if (screenshotDir) {
          const slug =
            route === '/' ? 'index' : route.replace(/^\/|\/$/g, '').replace(/[/.]/g, '-');
          await page.screenshot({
            path: path.join(screenshotDir, `${slug}--${viewport.name}.png`),
            fullPage: false,
          });
        }

        passedChecks += 1;
      }
    }

    // Interactive checks on desktop home route
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto(`${baseUrl}/`, { waitUntil: 'networkidle' });

    // 1. Hero social links right beside primary CTA
    assert.equal(
      await page.locator('.hero-social .social-inline-link').nth(0).getAttribute('href'),
      'https://www.instagram.com/teigtraumtuebingen'
    );
    assert.equal(
      await page.locator('.hero-social .social-inline-link').nth(1).getAttribute('href'),
      'https://share.google/AB7trjV4m7XwUGfRn'
    );

    // 2. Inquiry form XOR contact validation + smart PLZ/city scan
    await page.route('https://api.zippopotam.us/de/*', async (route) => {
      const zip = route.request().url().split('/').pop();
      if (zip === '72070') {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ places: [{ 'place name': 'Tübingen' }] }),
        });
        return;
      }
      await route.fulfill({ status: 404, contentType: 'application/json', body: '{}' });
    });

    let formspreeCalls = 0;
    let lastFormspreeBody = '';
    await page.route('https://formspree.io/f/xkovonjl', async (route) => {
      formspreeCalls += 1;
      lastFormspreeBody = route.request().postData() || '';
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ ok: true }),
      });
    });

    await page.fill('#name', 'Max Mustermann');
    await page.fill('#date', '2027-06-15');
    await page.selectOption('#guests', '20–30');

    // Test PLZ auto-recognition for 72070
    await page.fill('#location', '72070');
    await page.waitForFunction(() => {
      const el = document.querySelector('#location');
      return el && el.value === '72070 Tübingen';
    });
    assert.ok((await page.locator('#location-hint').textContent())?.includes('Tübingen'));

    // Test invalid contact rejected (neither email nor valid phone)
    await page.fill('#contact', 'nicht-gueltig');
    await page.click('.submit-button');
    const invalidContactMsg = await page.locator('#contact').evaluate((el) => el.validationMessage);
    assert.ok(
      invalidContactMsg.includes('E-Mail-Adresse') && invalidContactMsg.includes('Telefonnummer'),
      `Expected XOR contact validation message, got "${invalidContactMsg}"`
    );
    assert.equal(formspreeCalls, 0);

    // Test phone recognition
    await page.fill('#contact', '+49 170 1234567');
    assert.ok(
      (await page.locator('#contact-hint').textContent())?.includes('Telefonnummer erkannt')
    );

    // Test email recognition + Formspree submission
    await page.fill('#contact', 'max@beispiel.de');
    assert.ok(
      (await page.locator('#contact-hint').textContent())?.includes('E-Mail-Adresse erkannt')
    );

    await page.click('.submit-button');
    await page.waitForFunction(() => {
      const el = document.querySelector('#form-result');
      return el && !el.hidden && el.textContent.trim().length > 0;
    });
    assert.equal(formspreeCalls, 1);
    assert.ok(lastFormspreeBody.includes('max@beispiel.de'));
    assert.ok(lastFormspreeBody.includes('72070'));
    const resultText = await page.locator('#form-result').textContent();
    assert.ok(resultText?.includes('gelandet'), 'Formspree success message not shown');

    if (screenshotDir) {
      await page.locator('#anfrage').scrollIntoViewIfNeeded();
      await page.screenshot({
        path: path.join(screenshotDir, 'index-html--form-submitted--desktop.png'),
        fullPage: false,
      });
    }

    // 3. Test Formspree network failure -> mailto fallback + direct city entry
    expectingFormspreeError = true;
    await page.unroute('https://formspree.io/f/xkovonjl');
    await page.route('https://formspree.io/f/xkovonjl', async (route) => {
      await route.fulfill({ status: 500, body: 'Server error' });
    });
    await page.fill('#name', 'Erika Musterfrau');
    await page.fill('#contact', '+49 170 9876543');
    await page.fill('#date', '2027-07-01');
    await page.fill('#location', 'Reutlingen');
    await page.selectOption('#guests', '31–50');
    await page.click('.submit-button');
    await page.waitForFunction(() => {
      const link = document.querySelector('.form-result-fallback');
      return Boolean(link);
    });
    const fallbackHref = await page.locator('.form-result-fallback').getAttribute('href');
    assert.ok(fallbackHref?.startsWith('mailto:info@teigtraum-tuebingen.de?'));
    expectingFormspreeError = false;

    // 4. Verify tasting reservation mailto CTA, copy button & Cafe Mehrrettich info
    await page.goto(`${baseUrl}/tasting`, { waitUntil: 'networkidle' });
    const tastingMailto = await page.locator('.page-cta a.button').getAttribute('href');
    assert.ok(
      tastingMailto?.startsWith('mailto:mail@mehrrettich.de?'),
      'Missing Cafe Mehrrettich mailto CTA on tasting page'
    );
    await page.click('.copy-email-button');
    await page.waitForFunction(() => {
      const el = document.querySelector('#copy-feedback');
      return el && !el.hidden && el.textContent.trim().length > 0;
    });
    const copyFeedback = await page.locator('#copy-feedback').textContent();
    assert.ok(copyFeedback?.includes('mail@mehrrettich.de'), 'Copy feedback not shown');

    if (screenshotDir) {
      await page.goto(`${baseUrl}/`, { waitUntil: 'networkidle' });
      await page.locator('#pizzen').scrollIntoViewIfNeeded();
      await page.screenshot({
        path: path.join(screenshotDir, 'index-html--pizzen--desktop.png'),
        fullPage: false,
      });
    }

    // 5. Verify sticky navigation header, single-row mobile navbar, hero order, and tap targets
    for (const vp of [
      { name: 'desktop', width: 1280, height: 800 },
      { name: 'mobile-short', width: 375, height: 667 },
    ]) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.goto(`${baseUrl}/`, { waitUntil: 'networkidle' });

      if (vp.name === 'mobile-short') {
        const h1Box = await page.locator('.hero-home h1').boundingBox();
        const portraitBox = await page.locator('.hero-home .hero-portrait').boundingBox();
        const introBox = await page.locator('.hero-home .hero-intro').boundingBox();
        assert.ok(h1Box && portraitBox && introBox, 'Hero elements missing on mobile');
        assert.ok(
          portraitBox.y >= h1Box.y + h1Box.height - 2,
          `Expected hero portrait below H1 on mobile (h1 bottom=${h1Box.y + h1Box.height}, portrait y=${portraitBox.y})`
        );
        assert.ok(
          introBox.y >= portraitBox.y + portraitBox.height - 2,
          `Expected hero intro below portrait on mobile (portrait bottom=${portraitBox.y + portraitBox.height}, intro y=${introBox.y})`
        );

        const navPositions = await page
          .locator('.site-header nav a, .site-header .lang-switch a')
          .evaluateAll((els) =>
            els.map((el) => {
              const rect = el.getBoundingClientRect();
              return { y: rect.y, height: rect.height };
            })
          );
        assert.equal(navPositions.length, 6, 'Expected 5 navbar links + 1 language switcher link');
        assert.ok(
          navPositions.every((item) => Math.abs(item.y - navPositions[0].y) <= 8),
          `Mobile navbar wrapped across rows: ${JSON.stringify(navPositions)}`
        );

        const tapTargets = await page
          .locator(
            '.hero-actions .text-link, .hero-social .social-inline-link, .section-more, .booking-links a, .footer-action, .footer-bottom a'
          )
          .evaluateAll((els) =>
            els.map((el) => ({
              text: el.textContent?.trim(),
              height: el.getBoundingClientRect().height,
            }))
          );
        const smallTargets = tapTargets.filter((item) => item.height < 43.5);
        assert.deepEqual(
          smallTargets,
          [],
          `Mobile tap targets below 44px: ${JSON.stringify(smallTargets)}`
        );
      }

      await page.evaluate(() => window.scrollTo(0, 700));
      const headerBox = await page.locator('.site-header').boundingBox();
      assert.ok(headerBox, `Header missing on ${vp.name}`);
      assert.ok(
        Math.abs(headerBox.y) <= 1,
        `Sticky header not pinned at top on ${vp.name}: y=${headerBox.y}`
      );
      if (vp.name === 'mobile-short') {
        assert.ok(
          headerBox.height <= 68,
          `Mobile sticky navbar taller than single row: height=${headerBox.height}`
        );
      }
      if (screenshotDir) {
        await page.screenshot({
          path: path.join(screenshotDir, `index-html--sticky-nav--${vp.name}.png`),
          fullPage: false,
        });
      }
    }

    // 6. Verify timeline + FAQ toggle on /ablauf & single mobile gallery image
    await page.setViewportSize({ width: 375, height: 667 });
    await page.goto(`${baseUrl}/ablauf`, { waitUntil: 'networkidle' });
    const mobileGalleryVisible = await page
      .locator('.process-gallery figure')
      .evaluateAll((els) => els.filter((el) => getComputedStyle(el).display !== 'none').length);
    assert.equal(mobileGalleryVisible, 1, `Expected 1 visible gallery image on mobile ablauf`);

    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto(`${baseUrl}/ablauf`, { waitUntil: 'networkidle' });
    const desktopGalleryVisible = await page
      .locator('.process-gallery figure')
      .evaluateAll((els) => els.filter((el) => getComputedStyle(el).display !== 'none').length);
    assert.equal(desktopGalleryVisible, 2, `Expected 2 visible gallery images on desktop ablauf`);
    const faqCount = await page.locator('.faq-list details').count();
    assert.ok(faqCount >= 8, `Expected consolidated FAQ items on ablauf.html, got ${faqCount}`);
    const firstFaq = page.locator('.faq-list details').first();
    assert.equal(await firstFaq.getAttribute('open'), null);
    await firstFaq.locator('summary').click();
    assert.notEqual(
      await firstFaq.getAttribute('open'),
      null,
      'FAQ item on ablauf.html did not open'
    );
    if (screenshotDir) {
      await page.locator('.process-gallery').scrollIntoViewIfNeeded();
      await page.screenshot({
        path: path.join(screenshotDir, 'pages-ablauf-html--gallery--desktop.png'),
        fullPage: false,
      });
    }

    // 7. Verify robots.txt and sitemap.xml exist and serve cleanly
    const robotsRes = await page.request.get(`${baseUrl}/robots.txt`);
    assert.equal(robotsRes.status(), 200, 'robots.txt missing');
    const robotsBody = await robotsRes.text();
    assert.ok(robotsBody.includes('https://teigtraum-tuebingen.de/sitemap.xml'));

    const sitemapRes = await page.request.get(`${baseUrl}/sitemap.xml`);
    assert.equal(sitemapRes.status(), 200, 'sitemap.xml missing');
    const sitemapBody = await sitemapRes.text();
    assert.ok(sitemapBody.includes('https://teigtraum-tuebingen.de/tasting'));
    assert.ok(sitemapBody.includes('https://teigtraum-tuebingen.de/about'));
    assert.ok(sitemapBody.includes('https://teigtraum-tuebingen.de/ablauf'));
    assert.ok(sitemapBody.includes('https://teigtraum-tuebingen.de/en/'));
    assert.ok(sitemapBody.includes('https://teigtraum-tuebingen.de/en/tasting'));
    assert.ok(sitemapBody.includes('https://teigtraum-tuebingen.de/en/about'));
    assert.ok(sitemapBody.includes('https://teigtraum-tuebingen.de/en/process'));

    // 8. Verify legacy URLs & fragment/tab links preserve /tasting, /about, /catering, and /en/*
    for (const [oldPath, expectedLocation] of [
      ['/tasting', null],
      ['/tasting/', null],
      ['/en/', null],
      ['/en', '/en/'],
      ['/catering', '/'],
      ['/catering_en', '/en/'],
      ['/tasting_en', '/en/tasting'],
      ['/about_en', '/en/about'],
      ['/index_en.html', '/en/'],
      ['/pages/tasting.html', '/tasting'],
      ['/en/tasting.html', '/en/tasting'],
      ['/impressum.html', '/impressum'],
      ['/datenschutz.html', '/datenschutz'],
    ]) {
      const res = await page.request.get(`${baseUrl}${oldPath}`, { maxRedirects: 0 });
      if (expectedLocation) {
        assert.equal(res.status(), 301, `Expected 301 for legacy ${oldPath}`);
        assert.equal(res.headers().location, expectedLocation);
      } else {
        assert.equal(res.status(), 200, `Expected 200 for ${oldPath}`);
      }
    }

    await page.goto(`${baseUrl}/?tab=tasting`, { waitUntil: 'networkidle' });
    assert.equal(
      new URL(page.url()).pathname,
      '/tasting',
      'Legacy ?tab=tasting did not route to /tasting'
    );

    await page.goto('about:blank');
    await page.goto(`${baseUrl}/#tasting`, { waitUntil: 'networkidle' });
    assert.equal(
      new URL(page.url()).pathname,
      '/tasting',
      'Legacy /#tasting did not route to /tasting'
    );

    // 9. Verify real click navigation under file:// (catches root-slash 404s like href="/tasting")
    const fileIndexUrl = `file:///${path.join(ROOT_DIR, 'index.html').replace(/\\/g, '/')}`;
    await page.goto(fileIndexUrl, { waitUntil: 'load' });
    assert.notEqual(
      await page.evaluate(() => getComputedStyle(document.body).backgroundColor),
      'rgba(0, 0, 0, 0)',
      'CSS failed on file:// index.html'
    );

    for (const [selector, expectedEnding] of [
      ['header nav a:has-text("Tasting")', '/pages/tasting.html'],
      ['header nav a:has-text("Über mich")', '/pages/ueber-jan.html'],
      ['header nav a:has-text("Ablauf")', '/pages/ablauf.html'],
      ['footer a:has-text("Impressum")', '/pages/impressum.html'],
      ['footer a:has-text("Datenschutz")', '/pages/datenschutz.html'],
      ['header nav a:has-text("Home")', '/index.html'],
    ]) {
      await page.locator(selector).click();
      await page.waitForLoadState('load');
      assert.ok(
        page.url().startsWith('file://') && page.url().endsWith(expectedEnding),
        `file:// click "${selector}" landed on unexpected URL: ${page.url()}`
      );
      const bg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
      assert.notEqual(bg, 'rgba(0, 0, 0, 0)', `CSS missing after clicking ${selector}`);
    }

    // Also test trailing slash /tasting/ on Apache rewrite server + link click back to /ablauf
    await page.goto(`${baseUrl}/tasting/`, { waitUntil: 'networkidle' });
    assert.notEqual(
      await page.evaluate(() => getComputedStyle(document.body).backgroundColor),
      'rgba(0, 0, 0, 0)',
      'CSS failed on /tasting/'
    );
    await page.locator('header nav a:has-text("Ablauf")').click();
    await page.waitForLoadState('networkidle');
    assert.equal(new URL(page.url()).pathname, '/ablauf');

    // 10. Verify English branch: DE <-> EN toggle, mobile header, form validation, copy CTA, file:// nav
    await page.setViewportSize({ width: 375, height: 667 });
    await page.goto(`${baseUrl}/`, { waitUntil: 'networkidle' });
    await page.locator('.lang-switch a').click();
    await page.waitForLoadState('networkidle');
    assert.equal(new URL(page.url()).pathname, '/en/');
    assert.equal(await page.locator('html').getAttribute('lang'), 'en');
    const enMobileHeader = await page.locator('.site-header').boundingBox();
    assert.ok(
      enMobileHeader && enMobileHeader.height <= 68,
      `English mobile sticky navbar taller than single row: height=${enMobileHeader?.height}`
    );
    const enNavPositions = await page
      .locator('.site-header nav a, .site-header .lang-switch a')
      .evaluateAll((els) => els.map((el) => ({ y: el.getBoundingClientRect().y })));
    assert.ok(
      enNavPositions.every((item) => Math.abs(item.y - enNavPositions[0].y) <= 8),
      `English mobile navbar wrapped across rows: ${JSON.stringify(enNavPositions)}`
    );

    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto(`${baseUrl}/en/`, { waitUntil: 'networkidle' });
    await page.fill('#name', 'Jane Doe');
    await page.fill('#date', '2027-06-20');
    await page.selectOption('#guests', '20–30');
    await page.fill('#location', 'Tübingen');
    await page.fill('#contact', 'invalid');
    await page.click('.submit-button');
    const enInvalidMsg = await page.locator('#contact').evaluate((el) => el.validationMessage);
    assert.ok(
      enInvalidMsg.includes('email address') && enInvalidMsg.includes('phone number'),
      `Expected English contact validation message, got "${enInvalidMsg}"`
    );

    await page.unroute('https://formspree.io/f/xkovonjl');
    await page.route('https://formspree.io/f/xkovonjl', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ ok: true }),
      });
    });
    await page.fill('#contact', 'jane@example.com');
    assert.ok(
      (await page.locator('#contact-hint').textContent())?.includes('Email address recognized')
    );
    await page.click('.submit-button');
    await page.waitForFunction(() => {
      const el = document.querySelector('#form-result');
      return el && !el.hidden && el.textContent.trim().length > 0;
    });
    assert.ok((await page.locator('#form-result').textContent())?.includes('landed with me'));

    await page.goto(`${baseUrl}/en/tasting`, { waitUntil: 'networkidle' });
    await page.click('.copy-email-button');
    await page.waitForFunction(() => {
      const el = document.querySelector('#copy-feedback');
      return el && !el.hidden && el.textContent.trim().length > 0;
    });
    assert.ok((await page.locator('#copy-feedback').textContent())?.includes('Copied mail@'));

    const enFileUrl = `file:///${path.join(ROOT_DIR, 'en', 'index.html').replace(/\\/g, '/')}`;
    await page.goto(enFileUrl, { waitUntil: 'load' });
    for (const [selector, expectedEnding] of [
      ['header nav a:has-text("Tasting")', '/en/tasting.html'],
      ['header nav a:has-text("About me")', '/en/about.html'],
      ['header nav a:has-text("Process")', '/en/process.html'],
      ['footer a:has-text("Imprint")', '/en/imprint.html'],
      ['footer a:has-text("Privacy")', '/en/privacy.html'],
      ['.lang-switch a', '/pages/datenschutz.html'],
    ]) {
      await page.locator(selector).click();
      await page.waitForLoadState('load');
      assert.ok(
        page.url().startsWith('file://') && page.url().endsWith(expectedEnding),
        `file:// EN click "${selector}" landed on unexpected URL: ${page.url()}`
      );
    }

    passedChecks += 36;

    assert.deepEqual(consoleErrors, [], `Console errors: ${consoleErrors.join('; ')}`);
    assert.deepEqual(pageErrors, [], `Page errors: ${pageErrors.join('; ')}`);
    assert.deepEqual(failedResponses, [], `Failed HTTP responses: ${failedResponses.join('; ')}`);

    console.log(`All ${passedChecks} E2E viewport, link, and interaction checks passed.`);
  } finally {
    await browser.close();
    plainServer.close();
    apacheServer.close();
  }
}

run().catch((error) => {
  console.error(error);
  process.exit(1);
});
