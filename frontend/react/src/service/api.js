const API_BASE_URL =
  import.meta.env.VITE_API_URL || "http://localhost:5000/api";

const TOKEN_STORAGE_KEY = "syntaxcraft_token";

export function getAuthToken() {
  try {
    return localStorage.getItem(TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function setAuthToken(token) {
  try {
    if (token) {
      localStorage.setItem(TOKEN_STORAGE_KEY, token);
    } else {
      localStorage.removeItem(TOKEN_STORAGE_KEY);
    }
  } catch {
    // Ignore storage quota or privacy-mode errors
  }
}

export class ApiError extends Error {
  constructor(message, status, data = null) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.data = data;
  }
}

function buildUrl(endpoint, params) {
  const cleanEndpoint = endpoint.startsWith("/") ? endpoint : `/${endpoint}`;
  const url = new URL(`${API_BASE_URL}${cleanEndpoint}`);

  if (params && typeof params === "object") {
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== "") {
        url.searchParams.set(key, String(value));
      }
    });
  }

  return url.toString();
}

export async function apiRequest(endpoint, options = {}) {
  const { method = "GET", body, params, headers = {}, signal } = options;

  const token = getAuthToken();
  const isFormData =
    typeof FormData !== "undefined" && body instanceof FormData;

  const requestHeaders = {
    ...(isFormData ? {} : { "Content-Type": "application/json" }),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...headers,
  };

  const response = await fetch(buildUrl(endpoint, params), {
    method,
    headers: requestHeaders,
    body:
      body === undefined
        ? undefined
        : isFormData
          ? body
          : JSON.stringify(body),
    signal,
  });

  const contentType = response.headers.get("content-type") || "";
  const isJson = contentType.includes("application/json");
  const payload = isJson ? await response.json().catch(() => null) : await response.text().catch(() => "");

  if (!response.ok) {
    const message =
      (payload && typeof payload === "object" && (payload.message || payload.error)) ||
      `Request failed with status ${response.status}`;
    throw new ApiError(message, response.status, payload);
  }

  return payload;
}

export const authApi = {
  login(credentials) {
    return apiRequest("/auth/login", {
      method: "POST",
      body: credentials,
    });
  },
  register(userData) {
    return apiRequest("/auth/register", {
      method: "POST",
      body: userData,
    });
  },
  me() {
    return apiRequest("/auth/me");
  },
};

export const coursesApi = {
  list(params) {
    return apiRequest("/courses", { params });
  },
  getById(courseId) {
    return apiRequest(`/courses/${courseId}`);
  },
  create(courseData) {
    return apiRequest("/courses", {
      method: "POST",
      body: courseData,
    });
  },
  update(courseId, courseData) {
    return apiRequest(`/courses/${courseId}`, {
      method: "PUT",
      body: courseData,
    });
  },
  remove(courseId) {
    return apiRequest(`/courses/${courseId}`, {
      method: "DELETE",
    });
  },
};

export default {
  request: apiRequest,
  auth: authApi,
  courses: coursesApi,
  getToken: getAuthToken,
  setToken: setAuthToken,
  ApiError,
};