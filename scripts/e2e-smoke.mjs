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
    await page.getByRole('heading', { name: 'قسم القدرات' }).waitFor();

    await page.locator('button').filter({ hasText: 'المعاصر' }).first().click();
    await page.getByRole('button', { name: /التالي: إدخال البيانات والتواريخ/ }).click();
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
    await page.getByRole('heading', { name: 'قسم التحصيلي' }).waitFor();

    await page.getByRole('button', { name: /المصادر/ }).click();
    await page.locator('button').filter({ hasText: 'ناصر عبدالكريم' }).first().click();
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

  // Phase-end review regression: reviews must occupy their own dates
  // between phases, with no duplicate dates, lost tasks, or empty study days.
  {
    const { context, page } = await createTestPage();
    const pageErrors = [];
    page.on('pageerror', (error) => pageErrors.push(error.message));

    await page.goto(baseUrl, { waitUntil: 'domcontentloaded' });
    await page.getByRole('link', { name: 'القدرات', exact: true }).click();
    await waitForRoute(page, '/qiyas');
    await page.getByRole('heading', { name: 'قسم القدرات' }).waitFor();

    await page.locator('button').filter({ hasText: 'المعاصر' }).first().click();
    await page.getByRole('button', { name: /إضافة تدريب كمي/ }).click();
    await page.locator('button').filter({ hasText: 'المفكر' }).first().click();
    await page.getByRole('button', { name: /التالي: إدخال البيانات والتواريخ/ }).click();

    await page.locator('button.relative.h-7.w-12').click();
    await page.getByRole('button', { name: /مراجعة مرحلية تلقائية/ }).click();

    const numbers = page.locator('input[type="number"]');
    await numbers.nth(0).fill('1'); // One day of review at the phase boundary.
    await numbers.nth(1).fill('1'); // Foundation video.
    await numbers.nth(3).fill('1'); // Training video.

    const generate = page.getByRole('button', { name: /توليد الجدول الذكي/ });
    await generate.waitFor({ state: 'visible' });
    assert.equal(await generate.isDisabled(), false, 'Phase-review generation should be enabled after valid counts.');
    await generate.click();
    await page.getByRole('heading', { name: 'تأكيد الجدول' }).waitFor();

    await page.waitForFunction(() => {
      try {
        const state = JSON.parse(localStorage.getItem('study-planner-state-v3') || '{}');
        return Array.isArray(state.schedule?.days) && state.schedule.days.length > 0;
      } catch {
        return false;
      }
    });

    const schedule = await page.evaluate(() => JSON.parse(localStorage.getItem('study-planner-state-v3') || '{}').schedule);
    const dates = schedule.days.map((day) => day.date);
    assert.equal(new Set(dates).size, dates.length, 'Phase reviews must not duplicate calendar dates.');

    const foundationIndex = schedule.days.findIndex((day) => day.tasks.some((task) => task.sourceId === 'q-f1'));
    const reviewIndices = schedule.days.map((day, index) => day.isReviewDay ? index : -1).filter((index) => index >= 0);
    const trainingIndex = schedule.days.findIndex((day) => day.tasks.some((task) => task.sourceId === 'q-t2'));
    assert.equal(foundationIndex >= 0, true, 'The foundation task must be present.');
    assert.equal(reviewIndices.length, 1, 'Exactly one phase-review day should be inserted.');
    assert.equal(trainingIndex > reviewIndices[0], true, 'Training must start after the phase-review day.');
    assert.equal(reviewIndices[0] > foundationIndex, true, 'The phase-review day must follow foundation work.');

    const actualTasks = schedule.days.flatMap((day) => day.tasks.filter((task) => task.type === 'video' || task.type === 'test'));
    assert.equal(actualTasks.length, 2, 'All requested phase tasks must be retained.');
    assert.equal(
      schedule.days.every((day) => day.isRestDay || day.tasks.length > 0),
      true,
      'The generated schedule must not contain empty non-rest days after tasks are complete.'
    );
    assert.deepEqual(pageErrors, [], 'Phase-review generation should not produce uncaught browser errors.');

    await context.close();
    console.log('[e2e] phase-end review: unique dates, review order, task retention, and no empty study days passed');
  }

  // Mobile navigation smoke test at a common phone viewport.
  {
    const { context, page } = await createTestPage({ width: 390, height: 844 });
    await page.goto(baseUrl, { waitUntil: 'domcontentloaded' });
    await page.getByRole('button', { name: 'القائمة' }).click();
    await page.getByRole('link', { name: 'القدرات', exact: true }).click();
    await waitForRoute(page, '/qiyas');
    await page.getByRole('heading', { name: 'قسم القدرات' }).waitFor();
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
