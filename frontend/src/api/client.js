/**
 * API client configured for same-origin proxy (dev) or deployed backend (VITE_API_BASE_URL).
 * Always includes credentials so HttpOnly session cookies work cleanly.
 */

const RAW_BASE = (import.meta.env.VITE_API_BASE_URL || "").trim().replace(/\/+$/, "");

export const hasRemoteBackend = Boolean(RAW_BASE) || import.meta.env.DEV;

export const PORTFOLIO_PDF_FILENAME = "Kavin_M_Engineering_Portfolio.pdf";
export const PORTFOLIO_PDF_URL = `${import.meta.env.BASE_URL}${PORTFOLIO_PDF_FILENAME}`;

export function getApiUrl(path) {
  if (!path.startsWith("/")) {
    return `${RAW_BASE}/${path}`;
  }
  return `${RAW_BASE}${path}`;
}

export function resolveMediaUrl(url) {
  if (!url) return "";
  if (url.startsWith("http://") || url.startsWith("https://")) {
    return url;
  }
  if (url.startsWith("/uploads/")) {
    return getApiUrl(url);
  }
  if (url.startsWith("/images/") || url.startsWith("/certificates/")) {
    return `${import.meta.env.BASE_URL}${url.slice(1)}`;
  }
  return url;
}

function getCookieValue(name) {
  const match = document.cookie
    .split("; ")
    .find((row) => row.startsWith(`${name}=`));
  return match ? decodeURIComponent(match.split("=")[1]) : "";
}

let inMemoryCsrfToken = "";

export function setCsrfToken(token) {
  inMemoryCsrfToken = token || "";
}

export async function apiFetch(path, options = {}) {
  const method = (options.method || "GET").toUpperCase();
  const headers = new Headers(options.headers || {});

  const isFormData = options.body instanceof FormData;
  if (!isFormData && options.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  if (["POST", "PUT", "PATCH", "DELETE"].includes(method)) {
    const csrf = inMemoryCsrfToken || getCookieValue("portfolio_csrf_token");
    if (csrf) {
      headers.set("X-CSRF-Token", csrf);
    }
  }

  const response = await fetch(getApiUrl(path), {
    ...options,
    method,
    headers,
    credentials: "include",
  });

  const contentType = response.headers.get("content-type") || "";
  const isJson = contentType.includes("application/json");
  const payload = isJson ? await response.json() : null;

  if (!response.ok) {
    const err = new Error(
      (payload && (payload.detail?.message || payload.detail)) ||
        `Request failed (${response.status})`
    );
    err.status = response.status;
    err.payload = payload;
    throw err;
  }

  return payload;
}
