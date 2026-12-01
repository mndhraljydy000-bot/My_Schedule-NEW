import type { Page } from '../data/sources';
import { PAGE_PATHS } from './routes';
import { LOGIN_SEO, PAGE_SEO, SITE_URL } from './seo-data';

function upsertMeta(attr: 'name' | 'property', key: string, content: string) {
  let el = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function upsertCanonical(href: string) {
  let el = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!el) {
    el = document.createElement('link');
    el.rel = 'canonical';
    document.head.appendChild(el);
  }
  el.href = href;
}

function applyMetadata(
  metadata: { title: string; description: string; indexable: boolean },
  url: string,
) {
  document.title = metadata.title;
  upsertMeta('name', 'description', metadata.description);
  upsertMeta('property', 'og:title', metadata.title);
  upsertMeta('property', 'og:description', metadata.description);
  upsertMeta('property', 'og:url', url);
  upsertMeta('name', 'twitter:title', metadata.title);
  upsertMeta('name', 'twitter:description', metadata.description);
  upsertMeta('name', 'robots', metadata.indexable ? 'index,follow,max-image-preview:large' : 'noindex,nofollow,noarchive');
  upsertMeta('name', 'googlebot', metadata.indexable ? 'index,follow,max-image-preview:large' : 'noindex,nofollow,noarchive');
  upsertCanonical(url);
}

export function applyPageSeo(page: Page) {
  applyMetadata(PAGE_SEO[page], `${SITE_URL}${PAGE_PATHS[page]}`);
}

export function applyLoginSeo() {
  applyMetadata(LOGIN_SEO, `${SITE_URL}/login`);
}
