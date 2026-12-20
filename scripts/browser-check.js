/**
 * scripts/browser-check.js
 * -----------------------------------------------------------------------------
 * Purpose: walk the whole app in a real browser, the way a person would.
 *
 * Sign up, add an application, change its status, edit it, filter, search,
 * delete it, sign out, then sign in with the demo account. Writes a screenshot
 * of each stage to ./screenshots and prints what it found.
 *
 * Start the app first (node server/test/e2e-server.js serves it on port 4200
 * with an in-memory database), then run: node scripts/browser-check.js
 *
 * Playwright is not a project dependency, because the app itself does not need
 * it. Install it once with: npm install --no-save @playwright/test && npx playwright install chromium
 */
const { chromium } = require('@playwright/test');

const BASE = process.env.BASE || 'http://127.0.0.1:4200';
const OUT = process.env.OUT || require('path').join(__dirname, '..', 'screenshots');

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  const errors = [];
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push(String(e)));

  require('fs').mkdirSync(OUT, { recursive: true });
  const email = `check.${Date.now()}@example.com`;

  // 1. Sign up
  await page.goto(`${BASE}/register`);
  await page.locator('#fullName').fill('Local Check');
  await page.locator('#email').fill(email);
  await page.locator('#password').fill('Password123');
  await page.getByRole('button', { name: 'Create account' }).click();
  await page.waitForURL(`${BASE}/`);
  await page.waitForTimeout(600);
  await page.screenshot({ path: `${OUT}/01-empty.png`, fullPage: true });

  // 2. Add an application
  await page.getByRole('button', { name: 'Add application' }).click();
  await page.locator('#company').fill('Acme Corp');
  await page.locator('#role').fill('Full Stack Developer');
  await page.locator('#location').fill('Hyderabad');
  await page.locator('#link').fill('acme.example.com/jobs/42');
  await page.locator('#notes').fill('Referred by Priya.');
  await page.locator('form.form').getByRole('button', { name: 'Add application' }).click();
  await page.waitForTimeout(800);
  await page.screenshot({ path: `${OUT}/02-added.png`, fullPage: true });

  const added = await page.getByText('Acme Corp').first().isVisible();

  // 3. Change the status with the row select
  await page.getByLabel('Status for Acme Corp').selectOption('interview');
  await page.waitForTimeout(800);
  const statusText = await page.getByText('Application updated').or(page.getByText('Moved Acme Corp')).first().innerText().catch(() => '');

  // 4. Edit it
  await page.getByRole('button', { name: 'Edit' }).first().click();
  await page.locator('#role').fill('Senior Full Stack Developer');
  await page.locator('form.form').getByRole('button', { name: 'Save application' }).click();
  await page.waitForTimeout(800);
  const edited = await page.getByText('Senior Full Stack Developer').first().isVisible();

  // 5. Filter by status, then search
  await page.getByLabel('Status', { exact: true }).selectOption('offer');
  await page.waitForTimeout(700);
  const emptyFilter = await page.getByText('Nothing matches this filter').isVisible();
  await page.getByLabel('Status', { exact: true }).selectOption('all');
  await page.waitForTimeout(700);
  await page.locator('#search').fill('acme');
  await page.waitForTimeout(900);
  const searchHits = await page.getByText('Acme Corp').first().isVisible();
  await page.screenshot({ path: `${OUT}/03-after-edits.png`, fullPage: true });

  // 6. Delete it
  page.once('dialog', (dialog) => dialog.accept());
  await page.getByRole('button', { name: 'Delete' }).first().click();
  await page.waitForTimeout(900);
  const gone = await page.getByText('No applications yet').isVisible();
  await page.screenshot({ path: `${OUT}/04-deleted.png`, fullPage: true });

  // 7. Sign out and back in with the demo account
  await page.getByRole('button', { name: 'Sign out' }).click();
  await page.waitForURL('**/login');
  await page.locator('#email').fill('demo@jobtrack.demo');
  await page.locator('#password').fill('Demo1234');
  await page.getByRole('button', { name: 'Sign in' }).click();
  await page.waitForTimeout(1200);
  const demoRows = await page.locator('tbody tr').count();
  await page.screenshot({ path: `${OUT}/05-demo.png`, fullPage: true });

  console.log(JSON.stringify({ added, statusText, edited, emptyFilter, searchHits, gone, demoRows, errors }, null, 2));
  await browser.close();
})().catch((error) => { console.error('FAILED', error); process.exit(1); });
