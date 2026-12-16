const API_PATH = "/api";

const TOKEN_KEY = "dondecomo:business-token";

export function getToken() {
  if (typeof window === "undefined") return "";
  try {
    return window.localStorage.getItem(TOKEN_KEY) || "";
  } catch {
    return "";
  }
}

export function setToken(token) {
  if (typeof window === "undefined") return;
  if (token) window.localStorage.setItem(TOKEN_KEY, token);
  else window.localStorage.removeItem(TOKEN_KEY);
  window.dispatchEvent(new Event("dondecomo:token"));
}

export async function apiFetch(path, options = {}) {
  const token = getToken();
  const response = await fetch(`${API_PATH}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {}),
    },
    cache: "no-store",
  });

  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    if (response.status === 401) setToken("");
    throw new Error(payload.message || "No se pudo completar la solicitud.");
  }
  return payload;
}

export async function login(email, password) {
  return apiFetch("/auth/login", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });
}

export async function submitBusinessRequest(data) {
  return apiFetch("/business-requests", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export async function requestPasswordReset(email, cedula) {
  return apiFetch("/auth/password-reset-requests", {
    method: "POST",
    body: JSON.stringify({ email, cedula }),
  });
}

export async function changePassword(password, confirmPassword) {
  return apiFetch("/auth/me/password", {
    method: "POST",
    body: JSON.stringify({ password, confirmPassword }),
  });
}
