export const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";

export async function fetchJSON(path, opts) {
  const res = await fetch(`${API_URL}${path}`, opts);
  return res.json();
}

// Common JSON request helper with global toast on errors
export async function apiFetch(
  path,
  opts = {},
  { successMessage, autoToast = true } = {},
) {
  try {
    const res = await fetch(`${API_URL}${path}`, opts);
    const status = res.status;
    let data = null;
    try {
      data = await res.json();
    } catch (_) {
      data = null;
    }
    if (!res.ok) {
      const error = (data && (data.error || data.message)) || "server_error";
      if (autoToast && typeof window !== "undefined") {
        window.dispatchEvent(
          new CustomEvent("toast", {
            detail: {
              type: "error",
              title: `Error ${status}`,
              message: String(error),
              code: status,
            },
          }),
        );
      }
      return { ok: false, status, error, data };
    }
    if (successMessage && typeof window !== "undefined") {
      window.dispatchEvent(
        new CustomEvent("toast", {
          detail: {
            type: "success",
            title: "Success",
            message: successMessage,
          },
        }),
      );
    }
    return { ok: true, status, data };
  } catch (err) {
    if (typeof window !== "undefined") {
      window.dispatchEvent(
        new CustomEvent("toast", {
          detail: {
            type: "error",
            title: "Network error",
            message: err?.message || "Request failed",
          },
        }),
      );
    }
    return { ok: false, status: 0, error: "network_error", data: null };
  }
}
