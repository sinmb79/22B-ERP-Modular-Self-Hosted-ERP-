const browserApiUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";
const serverApiUrl = process.env.INTERNAL_API_URL ?? browserApiUrl;

export interface ApiErrorShape {
  error?: string;
  message?: string;
}

export interface SessionResponse {
  authenticated: boolean;
  user: {
    id: number;
    email: string;
    name: string;
  } | null;
  csrfToken: string | null;
}

export function getApiBaseUrl(): string {
  return typeof window === "undefined" ? serverApiUrl : browserApiUrl;
}

export async function apiFetch<T>(
  path: string,
  init: RequestInit & { csrfToken?: string } = {}
): Promise<T> {
  const headers = new Headers(init.headers);
  const { csrfToken, ...requestInit } = init;

  if (csrfToken) {
    headers.set("x-csrf-token", csrfToken);
  }

  if (requestInit.body && !headers.has("content-type")) {
    headers.set("content-type", "application/json");
  }

  const response = await fetch(`${getApiBaseUrl()}${path}`, {
    ...requestInit,
    headers,
    credentials: "include",
    cache: "no-store"
  });

  if (!response.ok) {
    const errorBody = (await response.json().catch(() => null)) as ApiErrorShape | null;
    throw new Error(errorBody?.message ?? `Request failed with ${response.status}`);
  }

  return (await response.json()) as T;
}
