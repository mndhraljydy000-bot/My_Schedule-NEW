import { readFileSync, writeFileSync, existsSync, rmSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath, pathToFileURL } from 'url';
import { build } from 'esbuild';

const __dirname = dirname(fileURLToPath(import.meta.url));
const rootDir = join(__dirname, '..');
const distDir = join(rootDir, 'dist');

const SITE_URL = 'https://my-schedule-black.vercel.app';
const SITE_NAME = 'منظومة المذاكرة';

if (!existsSync(distDir)) {
  console.error('[prerender] dist/ not found — run vite build first');
  process.exit(1);
}

const baseHtml = readFileSync(join(distDir, 'index.html'), 'utf-8');

const ssrOutDir = join(rootDir, '.ssr-build');
await build({
  entryPoints: [join(rootDir, 'src/ssr-entry.tsx')],
  bundle: true,
  outdir: ssrOutDir,
  format: 'esm',
  platform: 'node',
  jsx: 'automatic',
  define: { 'process.env.NODE_ENV': '"production"' },
  banner: {
    js: "import { createRequire } from 'module'; const require = createRequire(import.meta.url);",
  },
  external: ['react', 'react-dom', 'react-dom/server', 'react-router-dom'],
});

const { renderPage } = await import(
  pathToFileURL(join(ssrOutDir, 'ssr-entry.js')).href
);

const PAGES = [
  { key: 'home', path: '/', file: 'index.html' },
  { key: 'qiyas', path: '/qiyas', file: 'qiyas.html' },
  { key: 'tahsili', path: '/tahsili', file: 'tahsili.html' },
  { key: 'schedule', path: '/schedule', file: 'schedule.html' },
  { key: 'notes', path: '/notes', file: 'notes.html' },
  { key: 'login', path: '/login', file: 'login.html' },
];

const PAGE_META = JSON.parse(readFileSync(join(rootDir, 'src', 'utils', 'seo-data.json'), 'utf-8'));

function escapeHtml(str) {
  return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function setMeta(html, attr, key, content) {
  const pattern = new RegExp('<meta\\s+' + attr + '="' + key + '"[^>]*content="[^"]*"', 'i');
  const replacement = '<meta ' + attr + '="' + key + '" content="' + escapeHtml(content) + '"';
  if (pattern.test(html)) return html.replace(pattern, replacement);
  return html.replace('</head>', '  <meta ' + attr + '="' + key + '" content="' + escapeHtml(content) + '" />\n  </head>');
}

function setTitle(html, title) {
  return html.replace(/<title>[\s\S]*?<\/title>/, '<title>' + escapeHtml(title) + '</title>');
}

function setCanonical(html, url) {
  const pattern = /<link\s+rel="canonical"[^>]*href="[^"]*"/i;
  const replacement = '<link rel="canonical" href="' + url + '"';
  if (pattern.test(html)) return html.replace(pattern, replacement);
  return html.replace('</head>', '  <link rel="canonical" href="' + url + '" />\n  </head>');
}

function setJsonLd(html, page, metadata, url) {
  const websiteId = SITE_URL + '/#website';
  const graph = [
    {
      '@type': 'WebSite',
      '@id': websiteId,
      url: SITE_URL + '/',
      name: SITE_NAME,
      inLanguage: 'ar-SA',
    },
    {
      '@type': 'WebApplication',
      '@id': SITE_URL + '/#application',
      name: SITE_NAME,
      description: 'منصة ويب مجانية باللغة العربية لتنظيم الاستعداد لاختباري القدرات العامة والتحصيلي.',
      url: SITE_URL + '/',
      applicationCategory: 'EducationalApplication',
      operatingSystem: 'Any',
      inLanguage: 'ar-SA',
      isPartOf: { '@id': websiteId },
      offers: {
        '@type': 'Offer',
        price: '0',
        priceCurrency: 'SAR',
      },
    },
    {
      '@type': 'WebPage',
      '@id': url + '#webpage',
      url,
      name: metadata.title,
      description: metadata.description,
      inLanguage: 'ar-SA',
      isPartOf: { '@id': websiteId },
      ...(page.key === 'qiyas'
        ? { about: { '@type': 'Thing', name: 'اختبار القدرات العامة' } }
        : {}),
      ...(page.key === 'tahsili'
        ? { about: { '@type': 'Thing', name: 'الاختبار التحصيلي' } }
        : {}),
    },
  ];

  const json = JSON.stringify({ '@context': 'https://schema.org', '@graph': graph })
    .replace(/</g, '\\u003c');
  const script = '<script type="application/ld+json">' + json + '</script>';
  const pattern = /<script\b[^>]*type="application\/ld\+json"[\s\S]*?<\/script>/i;

  if (pattern.test(html)) return html.replace(pattern, script);
  return html.replace('</head>', '  ' + script + '\n  </head>');
}

function setRobots(html, indexable) {
  const directive = indexable ? 'index,follow,max-image-preview:large' : 'noindex,nofollow,noarchive';
  html = setMeta(html, 'name', 'robots', directive);
  return setMeta(html, 'name', 'googlebot', directive);
}

function injectRootContent(html, appHtml) {
  const rootPattern = /<div id="root"><\/div>/;
  if (rootPattern.test(html)) {
    return html.replace(rootPattern, '<div id="root">' + appHtml + '</div>');
  }
  return html.replace(/<div id="root">[\s\S]*?<\/div>\s*(?=<script|$)/, '<div id="root">' + appHtml + '</div>');
}

for (const page of PAGES) {
  const url = SITE_URL + page.path;
  const metadata = PAGE_META[page.key];

  if (!metadata) {
    throw new Error('Missing SEO metadata for ' + page.path);
  }

  let html = baseHtml;
  html = setTitle(html, metadata.title);
  html = setMeta(html, 'name', 'description', metadata.description);
  html = setMeta(html, 'property', 'og:title', metadata.title);
  html = setMeta(html, 'property', 'og:description', metadata.description);
  html = setMeta(html, 'property', 'og:url', url);
  html = setMeta(html, 'name', 'twitter:title', metadata.title);
  html = setMeta(html, 'name', 'twitter:description', metadata.description);
  html = setRobots(html, metadata.indexable === true);
  html = setCanonical(html, url);

  if (metadata.indexable === true) {
    html = setJsonLd(html, page, metadata, url);
  } else {
    html = html.replace(/<script\b[^>]*type="application\/ld\+json"[\s\S]*?<\/script>/gi, '');
  }

  const appHtml = renderPage(page.path);
  html = injectRootContent(html, appHtml);

  writeFileSync(join(distDir, page.file), html, 'utf-8');
  console.log('[prerender] wrote dist/' + page.file + ' (root: ' + appHtml.length + ' chars)');
}

console.log('[prerender] done');
rmSync(ssrOutDir, { recursive: true, force: true });
