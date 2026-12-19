import { useCallback, useSyncExternalStore } from "react";
import { APP_BASE_PATH } from "../lib/viteEnv";

export function stripBasePath(pathname: string): string {
  if (!APP_BASE_PATH) return pathname || "/";
  if (pathname === APP_BASE_PATH || pathname === `${APP_BASE_PATH}/`) {
    return "/";
  }
  if (pathname.startsWith(`${APP_BASE_PATH}/`)) {
    return pathname.slice(APP_BASE_PATH.length) || "/";
  }
  return pathname || "/";
}

export function withBasePath(path: string): string {
  const normalized = path.startsWith("/") ? path : `/${path}`;
  if (!APP_BASE_PATH) return normalized;
  if (
    normalized === APP_BASE_PATH ||
    normalized.startsWith(`${APP_BASE_PATH}/`)
  ) {
    return normalized;
  }
  return normalized === "/"
    ? `${APP_BASE_PATH}/`
    : `${APP_BASE_PATH}${normalized}`;
}

export function tabIdFromPathname(pathname: string): string {
  const relative = stripBasePath(pathname);
  const segment = relative.replace(/^\/+/, "").split("/")[0];
  return segment === "import-export" ? "keymap" : segment || "home";
}

export function pathnameFromTabId(tabId: string): string {
  return withBasePath(tabId === "home" ? "/" : `/${tabId}`);
}

function subscribeToNavigation(onChange: () => void) {
  window.addEventListener("popstate", onChange);
  return () => window.removeEventListener("popstate", onChange);
}

export function usePathname(): string {
  return useSyncExternalStore(
    subscribeToNavigation,
    () => stripBasePath(window.location.pathname),
  );
}

/**
 * Keeps the active tab in sync with the URL path (e.g. /keymap or
 * /cormoran/keymap when hosted under a subpath) so tabs are reachable via
 * direct links, browser reload, back/forward, and sharing.
 */
export function useUrlTab(): [string, (tabId: string) => void] {
  const tabId = tabIdFromPathname(usePathname());

  const navigate = useCallback((nextTabId: string) => {
    const path = pathnameFromTabId(nextTabId);
    if (window.location.pathname !== path) {
      window.history.pushState(null, "", path);
    }
    // Keep route-level consumers (including page metadata) in sync.
    window.dispatchEvent(new PopStateEvent("popstate"));
  }, []);

  return [tabId, navigate];
}
