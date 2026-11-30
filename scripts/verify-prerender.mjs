import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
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
  const metaLine = html.split('\n').find((line) => line.includes('<meta') && line.includes('name="' + name + '"'));
  if (!metaLine) return '';
  return metaLine.match(/content="([^"]*)"/i)?.[1] ?? '';
}

for (const page of pages) {
  const output = join(dist, page.file);
  assert.ok(existsSync(output), 'Missing prerendered file: ' + page.file);
  const html = readFileSync(output, 'utf8');
  assert.ok(html.includes('<link rel="canonical" href="' + site + page.path + '"'), 'Wrong canonical: ' + page.path);
  assert.ok(html.includes('<h1'), 'Missing H1: ' + page.path);
  const robots = getMetaContent(html, 'robots');
  if (page.indexable) {
    assert.ok(robots.includes('index,follow') && !robots.includes('noindex'), 'Public page was marked noindex: ' + page.path);
  } else {
    assert.ok(robots.includes('noindex,nofollow'), 'Private page is missing noindex: ' + page.path);
    assert.ok(!html.includes('application/ld+json'), 'Private page has structured data: ' + page.path);
  }
}

const home = readFileSync(join(dist, 'index.html'), 'utf8');
assert.ok(home.includes('href="/qiyas"'), 'Home navigation is missing the Qiyas link');
assert.ok(home.includes('href="/tahsili"'), 'Home navigation is missing the Tahsili link');

const sitemap = readFileSync(join(dist, 'sitemap.xml'), 'utf8');
for (const path of ['/schedule', '/notes', '/login']) {
  assert.ok(!sitemap.includes(site + path), 'Private route unexpectedly appears in sitemap: ' + path);
}
for (const path of ['/', '/qiyas', '/tahsili']) {
  assert.ok(sitemap.includes('<loc>' + site + path + '</loc>'), 'Public page missing from sitemap: ' + path);
}

console.log('[verify-prerender] six routes, robots directives, canonicals, navigation and sitemap checks passed');
