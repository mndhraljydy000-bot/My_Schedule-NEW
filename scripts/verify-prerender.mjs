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
  assert.ok(/<title>[^<]+<\/title>/.test(html), 'Missing title: ' + page.path);

  const robots = getMetaContent(html, 'robots');
  const googlebot = getMetaContent(html, 'googlebot');
  if (page.indexable) {
    assert.ok(robots.includes('index,follow') && !robots.includes('noindex'), 'Public page was marked noindex: ' + page.path);
    assert.ok(googlebot.includes('index,follow') && !googlebot.includes('noindex'), 'Public page has incorrect Googlebot directive: ' + page.path);

    const structured = readJsonLd(html, page.path);
    assert.equal(structured['@context'], 'https://schema.org', 'Wrong JSON-LD context: ' + page.path);
    assert.ok(Array.isArray(structured['@graph']), 'Missing JSON-LD graph: ' + page.path);

    const graph = structured['@graph'];
    assert.ok(graph.some((node) => node['@type'] === 'WebSite' && node.url === site + '/'), 'Missing WebSite entity: ' + page.path);
    assert.ok(graph.some((node) => node['@type'] === 'WebApplication' && node['@id'] === site + '/#application'), 'Missing WebApplication entity: ' + page.path);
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

console.log('[verify-prerender] six routes, titles, robots directives, canonicals, structured data, navigation and sitemap checks passed');
