import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { setTimeout as delay } from 'node:timers/promises';
import { chromium } from 'playwright';

const baseUrl = 'http://127.0.0.1:4173';
const supabaseHost = 'https://dfxjrhsfkiphofotlkti.supabase.co';
const server = spawn('node', ['node_modules/vite/bin/vite.js', 'preview', '--host', '127.0.0.1', '--port', '4173', '--strictPort'], {
  stdio: 'ignore',
  detached: true,
  env: process.env,
});

let browser;

async function waitForServer() {
  for (let attempt = 0; attempt < 60; attempt += 1) {
    try {
      const response = await fetch(baseUrl);
      if (response.ok) return;
    } catch {
      // The Vite preview server is still starting.
    }
    await delay(250);
  }
  throw new Error('Vite preview server did not become ready within 15 seconds.');
}

async function installApiMocks(page) {
  await page.route(`${supabaseHost}/**`, async (route) => {
    const request = route.request();
    const url = new URL(request.url());

    if (url.pathname.endsWith('/auth/v1/token')) {
      return route.fulfill({
        status: 400,
        contentType: 'application/json',
        body: JSON.stringify({ message: 'Invalid login credentials', code: 'invalid_credentials' }),
      });
    }

    if (url.pathname.includes('/rest/v1/user_schedules')) {
      return route.fulfill({ status: 200, contentType: 'application/json', body: '[]' });
    }

    if (url.pathname.endsWith('/functions/v1/telegram-verify')) {
      const payload = JSON.parse(request.postData() || '{}');
      const body = payload.action === 'create'
        ? { ok: true, code: 'e2e-session', deepLink: 'https://t.me/example_bot?start=e2e' }
        : payload.action === 'check'
          ? { ok: true, isMember: true }
          : { ok: true, status: 'verified', telegramUserId: 123456 };
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(body) });
    }

    return route.fulfill({ status: 200, contentType: 'application/json', body: '{}' });
  });
}

async function createTestPage(viewport = { width: 1280, height: 900 }) {
  const context = await browser.newContext({
    viewport,
    timezoneId: 'Asia/Aden',
    serviceWorkers: 'block',
  });
  await context.addInitScript(() => {
    if (localStorage.getItem('__e2e_cleaned') !== 'yes') {
      localStorage.clear();
      localStorage.setItem('__e2e_cleaned', 'yes');
    }
    // Exercise schedule generation without contacting the real Telegram service.
    localStorage.setItem('tg_verified', 'true');
  });
  const page = await context.newPage();
  await installApiMocks(page);
  return { context, page };
}

function getAdenToday() {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Aden',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date());
  const dateParts = Object.fromEntries(parts.map(({ type, value }) => [type, value]));
  const date = new Date(Date.UTC(
    Number(dateParts.year),
    Number(dateParts.month) - 1,
    Number(dateParts.day),
  ));

  return {
    isoDate: date.toISOString().slice(0, 10),
    weekday: date.getUTCDay(),
  };
}

async function waitForRoute(page, route) {
  await page.waitForURL((url) => url.pathname === route, { timeout: 8000 });
}

try {
  await waitForServer();
  browser = await chromium.launch({ headless: true });

  // Desktop smoke test: navigation, Qiyas schedule generation, task tracking,
  // local persistence, Notes autosave, and the login error state.
  {
    const { context, page } = await createTestPage();
    const pageErrors = [];
    page.on('pageerror', (error) => pageErrors.push(error.message));

    await page.goto(baseUrl, { waitUntil: 'domcontentloaded' });
    await page.getByRole('link', { name: 'القدرات', exact: true }).click();
    await waitForRoute(page, '/qiyas');
    await page.getByRole('heading', { name: 'جدول مذاكرة القدرات' }).waitFor();

    const prerenderedQiyas = await page.request.get(`${baseUrl}/qiyas.html`);
    assert.equal(prerenderedQiyas.status(), 200, 'Qiyas prerendered HTML should be served.');
    const qiyasHtml = await prerenderedQiyas.text();
    for (const term of ['التأسيس', 'تدريب كمي', 'تدريب لفظي', 'المعاصر', 'إينشتاين', 'المنصف', 'محمد المرشد', 'المفكر', 'دورة إيهاب عبد العظيم']) {
      assert.ok(qiyasHtml.includes(term), `Qiyas prerendered HTML should contain ${term} without user interaction.`);
    }

    await page.getByRole('button', { name: /إضافة تدريب كمي/ }).click();
    const quantDisclosure = page.locator('details').filter({ hasText: 'تدريب كمي' });
    await quantDisclosure.locator('summary').waitFor({ state: 'visible' });
    await page.getByRole('heading', { name: 'المفكر', exact: true }).waitFor({ state: 'visible' });
    await quantDisclosure.locator('summary').click();

    await page.locator('button').filter({ hasText: 'المعاصر' }).first().click();
    await page.getByRole('button', { name: /التالي: إدخال البيانات والتواريخ/ }).click();
    // Keep the first study day actionable when the default weekly rest day is Friday.
    const adenToday = getAdenToday();
    if (adenToday.weekday === 5) {
      await page.getByRole('button', { name: 'الجمعة', exact: true }).click();
    }
    await page.locator('input[type="date"]').nth(0).fill(adenToday.isoDate);
    const qiyasNumbers = page.locator('input[type="number"]');
    await qiyasNumbers.nth(0).fill('3');
    await qiyasNumbers.nth(1).fill('2');

    const generateQiyas = page.getByRole('button', { name: /توليد الجدول الذكي/ });
    await generateQiyas.waitFor({ state: 'visible' });
    assert.equal(await generateQiyas.isDisabled(), false, 'Qiyas generation should be enabled after valid counts.');
    await generateQiyas.click();

    await page.getByRole('heading', { name: 'تأكيد الجدول' }).waitFor();
    await page.getByRole('button', { name: /تأكيد الجدول وبدء المتابعة/ }).click();
    await page.getByRole('heading', { name: 'جدول المذاكرة الذكي' }).waitFor();

    const taskToggle = page.locator('button:has(svg.lucide-circle)').first();
    await taskToggle.waitFor({ state: 'visible' });
    await taskToggle.click();
    await page.getByRole('button', { name: /تأكيد إنجاز اليوم/ }).waitFor();
    await page.getByRole('button', { name: /تأكيد إنجاز اليوم/ }).click();
    await page.getByText('تم إنجاز هذا اليوم').waitFor();

    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.getByText('تم إنجاز هذا اليوم').waitFor();

    await page.getByRole('link', { name: 'المذكرة', exact: true }).click();
    await waitForRoute(page, '/notes');
    const noteText = 'اختبار الحفظ التلقائي — منظومة المذاكرة';
    const textarea = page.locator('textarea');
    await textarea.fill(noteText);
    await page.getByText('تم الحفظ', { exact: true }).waitFor({ timeout: 5000 });

    await page.getByRole('link', { name: 'الرئيسية', exact: true }).click();
    await waitForRoute(page, '/');
    await page.getByRole('link', { name: 'المذكرة', exact: true }).click();
    await waitForRoute(page, '/notes');
    assert.equal(await page.locator('textarea').inputValue(), noteText, 'Notes should persist after leaving and reopening the page.');

    await page.getByRole('button', { name: /مسح الكل/ }).click();
    assert.equal(await page.locator('textarea').inputValue(), '', 'Clear-all should empty the note.');

    await page.getByRole('button', { name: 'تسجيل الدخول' }).click();
    await waitForRoute(page, '/login');
    await page.locator('input[type="email"]').fill('student@example.com');
    await page.locator('input[type="password"]').fill('invalid-password');
    await page.getByRole('button', { name: 'دخول', exact: true }).click();
    await page.getByText('البريد الإلكتروني أو كلمة المرور غير صحيحة').waitFor();

    assert.deepEqual(pageErrors, [], 'Desktop flow should not produce uncaught browser errors.');
    await context.close();
    console.log('[e2e] desktop: Qiyas generation, task completion, reload persistence, Notes autosave/clear, and login error mapping passed');
  }

  // Tahsili flow: selecting a source and subject, entering task counts,
  // generating, and confirming a plan.
  {
    const { context, page } = await createTestPage();
    const pageErrors = [];
    page.on('pageerror', (error) => pageErrors.push(error.message));

    await page.goto(baseUrl, { waitUntil: 'domcontentloaded' });
    await page.getByRole('link', { name: 'التحصيلي', exact: true }).click();
    await waitForRoute(page, '/tahsili');
    await page.getByRole('heading', { name: 'جدول مذاكرة التحصيلي' }).waitFor();

    const prerenderedTahsili = await page.request.get(`${baseUrl}/tahsili.html`);
    assert.equal(prerenderedTahsili.status(), 200, 'Tahsili prerendered HTML should be served.');
    const tahsiliHtml = await prerenderedTahsili.text();
    for (const term of ['ناصر عبدالكريم', 'يلو', 'غشام', 'إينشتاين', 'الرياضيات', 'الفيزياء', 'الكيمياء', 'الأحياء']) {
      assert.ok(tahsiliHtml.includes(term), `Tahsili prerendered HTML should contain ${term} without user interaction.`);
    }

    await page.locator('main details > summary').first().click();
    await page.locator('main details details > summary').filter({ hasText: 'ناصر عبدالكريم' }).click();
    await page.locator('button').filter({ hasText: 'الرياضيات' }).first().click();
    await page.getByRole('button', { name: /التالي: إدخال البيانات والتواريخ/ }).click();

    const tahsiliNumbers = page.locator('input[type="number"]');
    await tahsiliNumbers.nth(0).fill('2');
    await tahsiliNumbers.nth(1).fill('1');

    const generateTahsili = page.getByRole('button', { name: /توليد الجدول الذكي/ });
    await generateTahsili.waitFor({ state: 'visible' });
    assert.equal(await generateTahsili.isDisabled(), false, 'Tahsili generation should be enabled after valid counts.');
    await generateTahsili.click();

    await page.getByRole('heading', { name: 'تأكيد الجدول' }).waitFor();
    await page.getByRole('button', { name: /تأكيد الجدول وبدء المتابعة/ }).click();
    await page.getByRole('heading', { name: 'جدول المذاكرة الذكي' }).waitFor();
    assert.deepEqual(pageErrors, [], 'Tahsili flow should not produce uncaught browser errors.');

    await context.close();
    console.log('[e2e] Tahsili: source/subject selection, generation, and confirmation passed');
  }

  // Mobile navigation smoke test at a common phone viewport.
  {
    const { context, page } = await createTestPage({ width: 390, height: 844 });
    await page.goto(baseUrl, { waitUntil: 'domcontentloaded' });
    const mobileMenu = page.locator('details:has(> summary[aria-label="القائمة"])');
    assert.equal(await mobileMenu.count(), 1, 'Mobile navigation disclosure should exist.');
    assert.equal(await mobileMenu.locator('a[href="/qiyas"]').count(), 1, 'Qiyas link should exist before the mobile menu is opened.');
    assert.equal(await mobileMenu.locator('a[href="/tahsili"]').count(), 1, 'Tahsili link should exist before the mobile menu is opened.');
    assert.equal(await mobileMenu.evaluate((element) => element.open), false, 'Mobile navigation should remain closed initially.');
    await page.locator('summary[aria-label="القائمة"]').click();
    await page.getByRole('link', { name: 'القدرات', exact: true }).last().click();
    await waitForRoute(page, '/qiyas');
    await page.getByRole('heading', { name: 'جدول مذاكرة القدرات' }).waitFor();
    await context.close();
    console.log('[e2e] mobile: menu and route navigation passed');
  }

  console.log('[e2e] all browser smoke tests passed');
} finally {
  if (browser) await browser.close();
  if (server.pid && process.platform !== 'win32') {
    try { process.kill(-server.pid, 'SIGTERM'); } catch { /* already stopped */ }
  } else {
    server.kill('SIGTERM');
  }
}
