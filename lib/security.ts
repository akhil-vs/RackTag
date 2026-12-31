import type { NextRequest } from "next/server";

export function getClientIp(request: NextRequest) {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  return request.headers.get("x-real-ip")?.trim() || "unknown";
}

export function isMutatingMethod(method: string) {
  return method === "POST" || method === "PUT" || method === "PATCH" || method === "DELETE";
}

export function isCsrfExemptPath(path: string) {
  return path === "/api/stripe/webhook" || path.startsWith("/api/v1/");
}

function hostFromUrl(value: string | null) {
  if (!value) return null;
  try {
    return new URL(value).host;
  } catch {
    return null;
  }
}

function requestHost(request: NextRequest) {
  const forwarded = request.headers.get("x-forwarded-host")?.split(",")[0]?.trim();
  return forwarded || request.headers.get("host") || request.nextUrl.host;
}

export function isSameOriginRequest(request: NextRequest) {
  const expectedHost = requestHost(request);
  const originHost = hostFromUrl(request.headers.get("origin"));
  if (originHost) return originHost === expectedHost;

  const refererHost = hostFromUrl(request.headers.get("referer"));
  if (refererHost) return refererHost === expectedHost;

  return false;
}

