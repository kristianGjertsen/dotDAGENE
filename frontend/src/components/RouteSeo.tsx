import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { fillEventPlaceholders } from '../lib/event';
import routes from '../routes.json';

// Keep metadata in sync when React Router navigates without a document load.
export function RouteSeo() {
  const { pathname } = useLocation();

  useEffect(() => {
    const route = routes.find(({ path }) => path === (pathname.replace(/\/+$/, '') || '/'));
    document.head
      .querySelector('meta[name="robots"]')
      ?.setAttribute('content', route ? 'index, follow' : 'noindex');
    if (!route) {
      document.title = 'Siden finnes ikke | dotDAGENE';
      return;
    }

    const url = new URL(route.path, 'https://dotdagene.no').href;
    const description = fillEventPlaceholders(route.description);
    document.title = route.title;
    for (const [selector, content] of [
      ['meta[name="description"]', description],
      ['meta[property="og:title"]', route.title],
      ['meta[property="og:description"]', description],
      ['meta[property="og:url"]', url],
      ['meta[name="twitter:title"]', route.title],
      ['meta[name="twitter:description"]', description],
    ]) {
      document.head.querySelector(selector)?.setAttribute('content', content);
    }
    document.head.querySelector('link[rel="canonical"]')?.setAttribute('href', url);
  }, [pathname]);

  return null;
}
