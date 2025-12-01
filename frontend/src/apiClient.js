const BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:3000";

async function request(path, options = {}) {
  const res = await fetch(`${BASE_URL}${path}`, {
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {})
    },
    ...options
  });

  if (!res.ok) {
    let message = "Something went wrong";
    try {
      const data = await res.json();
      message = data.message || message;
    } catch (e) {}
    throw new Error(message);
  }

  try {
    return await res.json();
  } catch {
    return null;
  }
}

export const api = {
  register(body) {
    return request("/user/register", {
      method: "POST",
      body: JSON.stringify(body)
    });
  },
  login(body) {
    return request("/user/login", {
      method: "POST",
      body: JSON.stringify(body)
    });
  },
  getDashboard() {
    return request("/api/home", {
      method: "GET"
    });
  },
  logout() {
    return request("/user/logout", {
      method: "POST"
    });
  }
};
