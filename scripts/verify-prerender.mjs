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

for (const page of pages) {
  const output = join(dist, page.file);
  assert.ok(existsSync(output), 'Missing prerendered file: ' + page.file);
  const html = readFileSync(output, 'utf8');
  const url = site + page.path;

  assert.ok(html.includes('<link rel="canonical" href="' + url + '"'), 'Wrong canonical: ' + page.path);
  assert.ok(html.includes('<h1'), 'Missing H1: ' + page.path);
  if (page.indexable) {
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

assert.ok(
  viteConfig.includes("globIgnores: ['**/supabase-*.js']") &&
  viteConfig.includes("cacheName: 'supabase-runtime-chunks'"),
  'Supabase code chunks must be excluded from precache and cached only after runtime use',
);
const serviceWorker = readFileSync(join(dist, 'sw.js'), 'utf8');
assert.ok(
  !/url\s*:\s*['"]assets\/supabase-[^'"]+\.js['"]/.test(serviceWorker),
  'Supabase code chunks must not appear in the generated service-worker precache manifest',
);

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
console.log('[verify-prerender] six routes, one H1 per public page, titles, robots directives, canonicals, structured data, llms.txt, IndexNow key, internal navigation, sitemap and bundle budget checks passed');
