import { useEffect } from 'react';
import { AppRoute, ROUTE_SEO, SITE_CONFIG } from '../config/siteConfig';

function upsertMeta(selector: string, attributeName: 'name' | 'property', key: string, value: string) {
  let el = document.querySelector<HTMLMetaElement>(selector);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attributeName, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', value);
}

function upsertCanonical(href: string) {
  let link = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!link) {
    link = document.createElement('link');
    link.setAttribute('rel', 'canonical');
    document.head.appendChild(link);
  }
  link.setAttribute('href', href);
}

export function useSeo(route: AppRoute) {
  useEffect(() => {
    const meta = ROUTE_SEO[route] || ROUTE_SEO['/'];
    const canonicalUrl = `${SITE_CONFIG.domain}${meta.canonicalPath === '/' ? '/' : meta.canonicalPath}`;

    document.title = meta.title;
    upsertMeta('meta[name="description"]', 'name', 'description', meta.description);
    upsertMeta('meta[property="og:title"]', 'property', 'og:title', meta.title);
    upsertMeta('meta[property="og:description"]', 'property', 'og:description', meta.description);
    upsertMeta('meta[property="og:url"]', 'property', 'og:url', canonicalUrl);
    upsertMeta('meta[name="twitter:title"]', 'name', 'twitter:title', meta.title);
    upsertMeta('meta[name="twitter:description"]', 'name', 'twitter:description', meta.description);
    upsertCanonical(canonicalUrl);
  }, [route]);
}
