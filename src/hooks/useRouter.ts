import { useCallback, useEffect, useState } from 'react';
import { AppRoute, ROUTE_SEO } from '../config/siteConfig';

const VALID_ROUTES = new Set<string>(Object.keys(ROUTE_SEO));

function resolveRouteFromLocation(): AppRoute {
  const path = window.location.pathname.replace(/\/+$/, '') || '/';
  if (VALID_ROUTES.has(path)) {
    return path as AppRoute;
  }
  return '/';
}

export function useRouter() {
  const [route, setRoute] = useState<AppRoute>(() => resolveRouteFromLocation());

  useEffect(() => {
    const handlePopState = () => {
      setRoute(resolveRouteFromLocation());
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const navigate = useCallback((target: AppRoute, sectionId?: string) => {
    const normalized: AppRoute = VALID_ROUTES.has(target) ? target : '/';
    if (window.location.pathname !== normalized) {
      window.history.pushState({}, '', normalized);
    }
    setRoute(normalized);

    if (sectionId) {
      window.setTimeout(() => {
        const el = document.getElementById(sectionId);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        } else {
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }
      }, 60);
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);

  return { route, navigate };
}
