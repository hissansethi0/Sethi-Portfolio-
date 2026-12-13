/**
 * Client API utility to communicate with the Express backend when running in full-stack mode.
 * Uses a fast timeout and strict JSON content-type validation so static hosts (e.g. Netlify)
 * skip API endpoints cleanly without blocking Firestore reads.
 */

const API_TIMEOUT_MS = 1200;

async function fetchWithTimeout(url: string, options: RequestInit = {}): Promise<Response> {
  const controller = new AbortController();
  const id = setTimeout(() => controller.abort(), API_TIMEOUT_MS);
  try {
    return await fetch(url, {
      ...options,
      signal: controller.signal,
    });
  } finally {
    clearTimeout(id);
  }
}

function isJsonResponse(res: Response): boolean {
  const contentType = res.headers.get('content-type') || '';
  return contentType.includes('application/json');
}

export async function apiGet<T>(endpoint: string): Promise<T | null> {
  try {
    const res = await fetchWithTimeout(endpoint, {
      headers: { Accept: 'application/json' },
    });
    if (!res.ok || !isJsonResponse(res)) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

export async function apiPost<T, B = unknown>(endpoint: string, body: B): Promise<T | null> {
  try {
    const res = await fetchWithTimeout(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify(body),
    });
    if (!res.ok || !isJsonResponse(res)) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

export async function apiPatch<T, B = unknown>(endpoint: string, body: B): Promise<T | null> {
  try {
    const res = await fetchWithTimeout(endpoint, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify(body),
    });
    if (!res.ok || !isJsonResponse(res)) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

export async function apiDelete(endpoint: string): Promise<boolean> {
  try {
    const res = await fetchWithTimeout(endpoint, {
      method: 'DELETE',
    });
    return res.ok && isJsonResponse(res);
  } catch {
    return false;
  }
}
