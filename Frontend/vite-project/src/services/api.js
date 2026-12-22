
const API = "/api";

// Common request handler
async function request(path, options = {}) {
  const response = await fetch(`${API}${path}`, {
    ...options,
    credentials: "include",
    headers: {
      ...(options.body instanceof FormData
        ? {}
        : options.body
          ? { "Content-Type": "application/json" }
          : {}),
      ...options.headers,
    },
  });

  const text = await response.text();
  let data = {};

  try {
    data = text ? JSON.parse(text) : {};
  } catch {
    throw new Error("Invalid server response");
  }

  if (!response.ok || data.success === false) {
    throw new Error(data.message || `Request failed (${response.status})`);
  }

  return data;
}

// Backward compatibility for existing pages
export async function api(path, options = {}) {
  const cleanPath = path.startsWith("/api")
    ? path.slice(4)
    : path;

  return request(cleanPath, options);
}

// Request helpers
function post(body) {
  return {
    method: "POST",
    body: JSON.stringify(body),
  };
}

function put(body) {
  return {
    method: "PUT",
    body: JSON.stringify(body),
  };
}

// AUTH APIs
export const authAPI = {
  register: (body) => request("/auth/register", post(body)),
  login: (body) => request("/auth/login", post(body)),
  logout: () => request("/auth/logout", { method: "POST" }),
  getProfile: () => request("/auth/profile"),
  updateAccount: (body) => request("/auth/update-account", put(body)),
  updatePassword: (body) => request("/auth/update-password", put(body)),
};

// COURSE APIs
export const courseAPI = {
  getAll: (params = "") =>
    request(`/courses${params ? `?${params}` : ""}`),

  getById: (id) => request(`/courses/${id}`),

  getMine: () => request("/courses/mine"),

  create: (body) => request("/courses/create", post(body)),

  update: (id, body) => request(`/courses/${id}`, put(body)),

  delete: (id) => request(`/courses/${id}`, {
    method: "DELETE",
  }),
};

// VIDEO APIs
export const videoAPI = {
  getByCourse: (courseId) =>
    request(`/videos/course/${courseId}`),

  getById: (videoId) =>
    request(`/videos/${videoId}`),

  upload: (courseId, formData) =>
    request(`/videos/${courseId}/upload`, {
      method: "POST",
      body: formData,
    }),

  update: (videoId, formData) =>
    request(`/videos/${videoId}`, {
      method: "PUT",
      body: formData,
    }),

  delete: (videoId) =>
    request(`/videos/${videoId}`, {
      method: "DELETE",
    }),
};


// ENROLLMENT APIs
export const enrollmentAPI = {
  getAll: () => request("/enrollments"),
};

// PAYMENT APIs
export const paymentAPI = {
  create: (body) => request("/payments", post(body)),
};

// NOTES APIs

export const noteAPI = {
  getAll: () => request("/notes"),

  getById: (id) => request(`/notes/${id}`),

  create: (body) =>
    request("/notes", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  update: (id, body) =>
    request(`/notes/${id}`, {
      method: "PUT",
      body: JSON.stringify(body),
    }),

  delete: (id) =>
    request(`/notes/${id}`, {
      method: "DELETE",
    }),
};



// QUIZ APIs
export const quizAPI = {
  getAll: () => request("/quizzes"),

  getById: (id) => request(`/quizzes/${id}`),

  create: (body) =>
    request("/quizzes", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  update: (id, body) =>
    request(`/quizzes/${id}`, {
      method: "PUT",
      body: JSON.stringify(body),
    }),

  delete: (id) =>
    request(`/quizzes/${id}`, {
      method: "DELETE",
    }),
};



// PROGRESS APIs
export const progressAPI = {
  getAll: () => request("/progress"),
};

// DASHBOARD APIs

export const instructorDashboardAPI = {
  getStats: () => request("/dashboard/instructor"),
};


// LEARNING APIs
export const learningAPI = {};
