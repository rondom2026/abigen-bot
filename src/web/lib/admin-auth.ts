const KEY = "admin_token";

export function getAdminToken(): string | null {
  return sessionStorage.getItem(KEY);
}

export function setAdminToken(token: string) {
  sessionStorage.setItem(KEY, token);
}

export function clearAdminToken() {
  sessionStorage.removeItem(KEY);
}

export async function adminFetch(path: string, options: RequestInit = {}) {
  const token = getAdminToken();
  return fetch(path, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      "x-admin-token": token || "",
      ...options.headers,
    },
  });
}
