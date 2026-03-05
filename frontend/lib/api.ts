export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:8000/api/v1";

async function request<T>(path: string, init?: RequestInit, token?: string): Promise<T> {
  const headers: HeadersInit = {
    "Content-Type": "application/json",
    ...(init?.headers ?? {}),
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(`${API_BASE_URL}${path}`, {
    ...init,
    headers,
    cache: "no-store",
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(text || `Request failed: ${res.status}`);
  }

  return (await res.json()) as T;
}

export const api = {
  register: (username: string, password: string) =>
    request<{ id: number; username: string }>("/auth/register", {
      method: "POST",
      body: JSON.stringify({ username, password }),
    }),
  login: (username: string, password: string) =>
    request<{ access_token: string; token_type: string }>("/auth/login", {
      method: "POST",
      body: JSON.stringify({ username, password }),
    }),
  subjects: (token: string) => request<string[]>("/questions/subjects", undefined, token),
  topics: (token: string, subject_name: string) =>
    request<string[]>(`/questions/topics?subject_name=${encodeURIComponent(subject_name)}`, undefined, token),
  analytics: (token: string) => request<any>("/analytics/me", undefined, token),
  startTest: (token: string, subject_name: string, topic_name?: string) =>
    request<any>(
      "/tests/start",
      {
        method: "POST",
        body: JSON.stringify({ subject_name, topic_name: topic_name || null }),
      },
      token
    ),
  answer: (token: string, sessionId: number, selected_option_index: number) =>
    request<any>(
      `/tests/${sessionId}/answer`,
      {
        method: "POST",
        body: JSON.stringify({ selected_option_index }),
      },
      token
    ),
  review: (token: string, sessionId: number) => request<any>(`/tests/${sessionId}/review`, undefined, token),
};


