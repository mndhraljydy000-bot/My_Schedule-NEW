import assert from 'node:assert/strict';
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { gzipSync, brotliCompressSync } from 'node:zlib';
import { join } from 'node:path';

const dist = join(process.cwd(), 'dist');
const site = 'https://my-schedule-black.vercel.app';
const pages = [
  { path: '/', file: 'index.html', indexable: true },
  { path: '/qiyas', file: 'qiyas.html', indexable: true },
  { path: '/tahsili', file: 'tahsili.html', indexable: true },
  { path: '/schedule', file: 'schedule.html', indexable: false },
  { path: '/notes', file: 'notes.html', indexable: false },
  { path: '/login', file: 'login.html', indexable: false },
];

function getMetaContent(html, name) {
  const metaLine = html.split('\n').find((line) =>
    line.includes('<meta') && line.includes('name="' + name + '"')
  );
  if (!metaLine) return '';
  return metaLine.match(/content="([^"]*)"/i)?.[1] ?? '';
}

function readJsonLd(html, pagePath) {
  const matches = [...html.matchAll(/<script\b[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/gi)];
  assert.equal(matches.length, 1, 'Expected one JSON-LD block: ' + pagePath);
  try {
    return JSON.parse(matches[0][1]);
  } catch (error) {
    assert.fail('Invalid JSON-LD on ' + pagePath + ': ' + String(error));
  }
}


function findDetailsBySummary(html, summaryLabel) {
  let searchFrom = 0;
  let labelIndex = html.indexOf(summaryLabel, searchFrom);

  while (labelIndex >= 0) {
    const detailsStart = html.lastIndexOf('<details', labelIndex);
    const detailsEnd = html.indexOf('</details>', labelIndex);
    if (detailsStart >= 0 && detailsEnd >= 0) {
      const openingEnd = html.indexOf('>', detailsStart);
      const summaryStart = html.indexOf('<summary', openingEnd);
      const summaryEnd = html.indexOf('</summary>', summaryStart);
      if (
        openingEnd >= 0 &&
        summaryStart >= 0 &&
        summaryEnd >= 0 &&
        summaryEnd <= detailsEnd
      ) {
        const summary = html.slice(summaryStart, summaryEnd);
        if (summary.includes(summaryLabel)) {
          return {
            attributes: html.slice(detailsStart + '<details'.length, openingEnd),
            content: html.slice(openingEnd + 1, detailsEnd),
          };
        }
      }
    }

    searchFrom = labelIndex + summaryLabel.length;
    labelIndex = html.indexOf(summaryLabel, searchFrom);
  }

  return null;
}

function headingTexts(html) {
  return [...html.matchAll(/<h2\b[^>]*>([\s\S]*?)<\/h2>/gi)]
    .map((match) => match[1].replace(/<[^>]*>/g, '').trim());
}

for (const page of pages) {
  const output = join(dist, page.file);
  assert.ok(existsSync(output), 'Missing prerendered file: ' + page.file);
  const html = readFileSync(output, 'utf8');
  const url = site + page.path;

  assert.ok(html.includes('<link rel="canonical" href="' + url + '"'), 'Wrong canonical: ' + page.path);
  assert.ok(html.includes('<h1'), 'Missing H1: ' + page.path);
  if (page.indexable) {
    if (page.path === '/qiyas') {
      const qiyasH1 = html.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/i)?.[1]?.replace(/<[^>]*>/g, '').trim() ?? '';
      assert.equal(qiyasH1, 'قسم القدرات', 'Qiyas visible H1 must remain unchanged');
      assert.match(html, /<title>جدول مذاكرة القدرات في السعودية \| منظومة المذاكرة<\/title>/, 'Qiyas SEO title must reflect the Saudi target market');

      const qiyasGuide = findDetailsBySummary(html, 'دليل اختيار المصادر وإعداد خطة القدرات');
      assert.ok(qiyasGuide, 'Qiyas initial HTML must contain the expandable study guide.');
      assert.doesNotMatch(qiyasGuide.attributes, /(?:^|\s)open(?:\s|=|$)/i, 'Qiyas study guide must remain collapsed initially.');
      for (const term of ['ابدأ من المرحلة التي تناسبك', 'إذا كنت تبدأ من الصفر:', 'أما إذا كنت قد أنهيت التأسيس:', 'مرحلة التأسيس:', 'مرحلة التدريب:', 'لا تنسَ المراجعة', 'اختر مصادرك بعناية، وأدخل بياناتك، ودع المنظومة ترتب لك طريق المذاكرة.']) {
        assert.ok(qiyasGuide.content.includes(term), 'Qiyas study guide is missing: ' + term);
      }

      const foundationDisclosure = findDetailsBySummary(html, 'إضافة مصدر التأسيس');
      assert.ok(foundationDisclosure, 'Qiyas initial HTML must contain the foundation disclosure.');
      assert.doesNotMatch(foundationDisclosure.attributes, /(?:^|\s)open(?:\s|=|$)/i, 'Foundation sources must remain collapsed initially.');

      const quantDisclosure = findDetailsBySummary(html, 'إضافة تدريب كمي');
      assert.ok(quantDisclosure, 'Qiyas initial HTML must contain the closed quantitative training disclosure.');
      assert.doesNotMatch(quantDisclosure.attributes, /(?:^|\s)open(?:\s|=|$)/i, 'Quantitative training must remain collapsed initially.');
      assert.deepEqual(
        headingTexts(quantDisclosure.content).sort(),
        ['المنصف', 'المفكر'].sort(),
        'Quantitative source cards must be inside their own disclosure, not only mentioned in a trigger label.',
      );

      const verbalDisclosure = findDetailsBySummary(html, 'إضافة تدريب لفظي');
      assert.ok(verbalDisclosure, 'Qiyas initial HTML must contain the closed verbal training disclosure.');
      assert.doesNotMatch(verbalDisclosure.attributes, /(?:^|\s)open(?:\s|=|$)/i, 'Verbal training must remain collapsed initially.');
      assert.deepEqual(
        headingTexts(verbalDisclosure.content),
        ['دورة إيهاب عبد العظيم'],
        'Verbal source card must be inside its own disclosure, not only mentioned in a trigger label.',
      );
    }
    if (page.path === '/tahsili') {
      const tahsiliH1 = html.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/i)?.[1]?.replace(/<[^>]*>/g, '').trim() ?? '';
      assert.equal(tahsiliH1, 'قسم التحصيلي', 'Tahsili visible H1 must remain unchanged');
      assert.match(html, /<title>جدول مذاكرة التحصيلي العلمي في السعودية \| منظومة المذاكرة<\/title>/, 'Tahsili SEO title must reflect the Saudi scientific-track audience');

      const tahsiliGuide = findDetailsBySummary(html, 'دليل اختيار المصادر وإعداد الخطة');
      assert.ok(tahsiliGuide, 'Tahsili initial HTML must contain the expandable study guide.');
      assert.doesNotMatch(tahsiliGuide.attributes, /(?:^|\s)open(?:\s|=|$)/i, 'Tahsili study guide must remain collapsed initially.');
      for (const term of ['ابدأ باختيار مصدرك وموادك', 'رتّب المواد حسب أولويتك', 'المراجعة الأسبوعية', 'المراجعة بعد فترة محددة', 'المراجعة المرحلية']) {
        assert.ok(tahsiliGuide.content.includes(term), 'Tahsili study guide is missing: ' + term);
      }
      for (const term of ['ناصر عبدالكريم', 'يلو', 'غشام', 'إينشتاين', 'الرياضيات', 'الفيزياء', 'الكيمياء', 'الأحياء']) {
        assert.ok(html.includes(term), 'Tahsili prerendered HTML is missing initial content: ' + term);
      }
      assert.match(html, /<details[^>]*>[\s\S]*ناصر عبدالكريم[\s\S]*الرياضيات/, 'Tahsili source and subject choices should be present in native disclosure HTML');
    }
    const h1Count = (html.match(/<h1\b/gi) || []).length;
    assert.equal(h1Count, 1, 'Expected exactly one H1 on public page: ' + page.path);
  }
  assert.ok(/<title>[^<]+<\/title>/.test(html), 'Missing title: ' + page.path);

  const robots = getMetaContent(html, 'robots');
  const googlebot = getMetaContent(html, 'googlebot');
  if (page.indexable) {
    assert.ok(robots.includes('index,follow') && !robots.includes('noindex'), 'Public page was marked noindex: ' + page.path);
    assert.ok(googlebot.includes('index,follow') && !googlebot.includes('noindex'), 'Public page has incorrect Googlebot directive: ' + page.path);
    assert.ok(html.includes('href="/qiyas"'), 'Public page is missing the Qiyas internal link: ' + page.path);
    assert.ok(html.includes('href="/tahsili"'), 'Public page is missing the Tahsili internal link: ' + page.path);

    const structured = readJsonLd(html, page.path);
    assert.equal(structured['@context'], 'https://schema.org', 'Wrong JSON-LD context: ' + page.path);
    assert.ok(Array.isArray(structured['@graph']), 'Missing JSON-LD graph: ' + page.path);

    const graph = structured['@graph'];
    assert.ok(graph.some((node) => node['@type'] === 'WebSite' && node.url === site + '/'), 'Missing WebSite entity: ' + page.path);
    assert.ok(!graph.some((node) => node['@type'] === 'WebApplication' || node['@type'] === 'SoftwareApplication'), 'Do not publish SoftwareApplication markup without real review or aggregate rating data: ' + page.path);
    assert.ok(graph.some((node) => node['@type'] === 'WebPage' && node.url === url && node.name), 'Missing route-specific WebPage entity: ' + page.path);
  } else {
    assert.ok(robots.includes('noindex,nofollow'), 'Private page is missing noindex: ' + page.path);
    assert.ok(googlebot.includes('noindex,nofollow'), 'Private page is missing Googlebot noindex: ' + page.path);
    assert.ok(!html.includes('application/ld+json'), 'Private page has structured data: ' + page.path);
  }
}

const home = readFileSync(join(dist, 'index.html'), 'utf8');
assert.ok(home.includes('href="/qiyas"'), 'Home navigation is missing the Qiyas link');
assert.ok(home.includes('href="/tahsili"'), 'Home navigation is missing the Tahsili link');

const homeMainStart = home.indexOf('<main');
const homeMainEnd = home.indexOf('</main>', homeMainStart);
assert.ok(homeMainStart >= 0 && homeMainEnd > homeMainStart, 'Home prerender must contain its main content');
const homeMain = home.slice(homeMainStart, homeMainEnd);
assert.ok(homeMain.includes('href="/qiyas"'), 'Home main content must contain a contextual Qiyas link');
assert.ok(homeMain.includes('href="/tahsili"'), 'Home main content must contain a contextual Tahsili link');

const homeMainStart = home.indexOf('<main');
const homeMainEnd = home.indexOf('</main>', homeMainStart);
assert.ok(homeMainStart >= 0 && homeMainEnd > homeMainStart, 'Home prerender must contain its main content');
const homeMain = home.slice(homeMainStart, homeMainEnd);


// Confirm the existing navigation anchors remain present in the prerendered home page.

const llms = readFileSync(join(dist, 'llms.txt'), 'utf8');
assert.match(llms, /^#\s+منظومة المذاكرة/m, 'Missing llms.txt title');
for (const path of ['/', '/qiyas', '/tahsili']) {
  assert.ok(llms.includes(site + path), 'llms.txt is missing public page: ' + path);
}

const indexNowKeyFiles = readdirSync(dist).filter((file) => /^[a-f0-9]{32}\.txt$/i.test(file));
assert.equal(indexNowKeyFiles.length, 1, 'Expected one IndexNow key file at the site root');
const indexNowKey = indexNowKeyFiles[0].replace(/\.txt$/i, '');
assert.equal(readFileSync(join(dist, indexNowKeyFiles[0]), 'utf8').trim(), indexNowKey, 'IndexNow key file must contain only its key');

const sitemap = readFileSync(join(dist, 'sitemap.xml'), 'utf8');
for (const path of ['/schedule', '/notes', '/login']) {
  assert.ok(!sitemap.includes(site + path), 'Private route unexpectedly appears in sitemap: ' + path);
}
for (const path of ['/', '/qiyas', '/tahsili']) {
  assert.ok(sitemap.includes('<loc>' + site + path + '</loc>'), 'Public page missing from sitemap: ' + path);
}

const robotsTxt = readFileSync(join(dist, 'robots.txt'), 'utf8');
for (const agent of ['Googlebot', 'bingbot', 'OAI-SearchBot', 'ChatGPT-User']) {
  assert.ok(robotsTxt.includes('User-agent: ' + agent), 'robots.txt is missing ' + agent + ' rules');
}
assert.ok(robotsTxt.includes('Sitemap: ' + site + '/sitemap.xml'), 'robots.txt sitemap URL is incorrect');

const mainEntry = readFileSync(join(process.cwd(), 'src/main.tsx'), 'utf8');
assert.ok(
  /caches\.delete\(['"]supabase-api['"]\)/.test(mainEntry),
  'The app must delete the legacy Supabase API cache when it starts',
);

const viteConfig = readFileSync(join(process.cwd(), 'vite.config.ts'), 'utf8');
assert.ok(
  !/urlPattern\s*:\s*[^,\n]*supabase\.co/i.test(viteConfig) &&
  !/cacheName\s*:\s*['"]supabase-api['"]/i.test(viteConfig),
  'Supabase API responses must not be cached by the Workbox runtime configuration',
);


const vercelConfig = JSON.parse(readFileSync(join(process.cwd(), 'vercel.json'), 'utf8'));
assert.equal(vercelConfig.trailingSlash, false, 'Vercel must redirect trailing-slash URLs to canonical paths');
const rewriteSources = (vercelConfig.rewrites ?? []).map((rewrite) => rewrite.source);
assert.ok(rewriteSources.includes('/qiyas') && rewriteSources.includes('/tahsili'), 'Vercel must keep explicit rewrites for SEO routes');
assert.ok(!rewriteSources.some((source) => source === '/(.*)' || source === '/:path*'), 'Vercel must not rewrite every unknown URL to the home page');

const serviceWorkerConfig = readFileSync(join(process.cwd(), 'vite.config.ts'), 'utf8');
assert.ok(serviceWorkerConfig.includes('navigateFallbackDenylist'), 'Workbox must exclude prerendered SEO routes from the SPA navigation fallback');
assert.match(serviceWorkerConfig, /qiyas[\s\S]*tahsili/, 'Workbox denylist must include both SEO routes');

const assetsDir = join(dist, 'assets');
assert.ok(existsSync(assetsDir), 'Missing Vite assets directory');
const jsFiles = readdirSync(assetsDir).filter((file) => file.endsWith('.js'));
assert.ok(jsFiles.length > 0, 'No JavaScript assets were generated');

const bundleMetrics = jsFiles.map((file) => {
  const bytes = readFileSync(join(assetsDir, file));
  return {
    file,
    rawBytes: bytes.length,
    gzipBytes: gzipSync(bytes).length,
    brotliBytes: brotliCompressSync(bytes).length,
  };
});
const largestBundle = Math.max(...bundleMetrics.map((item) => item.rawBytes));
const totalRawBytes = bundleMetrics.reduce((sum, item) => sum + item.rawBytes, 0);
const totalGzipBytes = bundleMetrics.reduce((sum, item) => sum + item.gzipBytes, 0);
const totalBrotliBytes = bundleMetrics.reduce((sum, item) => sum + item.brotliBytes, 0);
const oversizedBundles = bundleMetrics.filter((item) => item.rawBytes > 500 * 1024);

assert.equal(
  oversizedBundles.length,
  0,
  'JavaScript chunk exceeds the 500 KiB budget: ' + oversizedBundles.map((item) => item.file + ' (' + item.rawBytes + ' bytes)').join(', '),
);

console.log('[verify-bundle]', JSON.stringify({
  chunkCount: bundleMetrics.length,
  largestChunkBytes: largestBundle,
  totalRawBytes,
  totalGzipBytes,
  totalBrotliBytes,
  chunkDetails: bundleMetrics.sort((a, b) => b.rawBytes - a.rawBytes),
}, null, 2));
console.log('[verify-prerender] six routes, route-specific H1s, Qiyas training source cards in closed disclosures, prerendered Tahsili content, robots directives, canonicals, structured data, 404-safe Vercel rewrites, Workbox route exclusions, llms.txt, IndexNow key, internal navigation, sitemap and bundle budget checks passed');
