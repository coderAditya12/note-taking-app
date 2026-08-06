const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000';

export async function apiFetch<T = any>(
  endpoint: string,
  options: RequestInit = {}
): Promise<{ data: T | null; error: string | null; status: number }> {
  try {
    const res = await fetch(`${API_BASE}${endpoint}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...(options.headers || {}),
      },
      credentials: 'include', // Automatically send and receive HttpOnly cookies
    });

    const data = await res.json().catch(() => null);

    if (!res.ok) {
      return {
        data: null,
        error: data?.error || `Request failed with status ${res.status}`,
        status: res.status,
      };
    }

    return { data, error: null, status: res.status };
  } catch (err: any) {
    console.error('API Fetch error:', err);
    return {
      data: null,
      error: 'Unable to connect to the server. Please check your connection.',
      status: 500,
    };
  }
}
