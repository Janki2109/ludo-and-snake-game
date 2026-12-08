// Resolves the public, shareable frontend URL used to build invitation links.
//
// In production this MUST come from the VITE_APP_URL build-time env var — it
// is set explicitly at deploy time rather than inferred from
// window.location.origin, so invitation links are correct even behind a CDN,
// custom domain, or proxy where the browser's origin might not match the
// canonical public URL.
//
// In local dev, VITE_APP_URL is optional: falling back to
// window.location.origin (i.e. http://localhost:5173) is expected and fine,
// since a localhost link is exactly what a developer testing locally wants.
export interface PublicUrlResult {
  url: string | null;
  error: string | null;
}

export function getPublicAppUrl(): PublicUrlResult {
  const configured = import.meta.env.VITE_APP_URL?.trim();

  if (configured) {
    return { url: configured.replace(/\/+$/, ""), error: null };
  }

  if (import.meta.env.DEV) {
    return { url: window.location.origin, error: null };
  }

  // Production build with no VITE_APP_URL set: never silently fall back to
  // window.location.origin here (it could be a localhost-like internal
  // hostname, or simply wrong behind a proxy) — surface a clear error instead.
  return {
    url: null,
    error: "VITE_APP_URL is not configured for this deployment. Invitation links cannot be generated until it's set.",
  };
}

export function buildRoomInviteLink(code: string): PublicUrlResult {
  const { url, error } = getPublicAppUrl();
  if (!url) return { url: null, error };
  return { url: `${url}/room/${code}`, error: null };
}
