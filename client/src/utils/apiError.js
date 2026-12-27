/**
 * Extract a human-readable message from any API / network error shape
 * produced by axiosInstance (success-unwrapped bodies, validation
 * `errors` arrays, network failures, plain Errors).
 */
export function getErrorMessage(error, fallback = "Something went wrong. Please try again.") {
  if (!error) return fallback;

  const data = error.response?.data;

  // Validation payloads: { success:false, message:"Validation failed", errors:[{field,message}] }
  if (Array.isArray(data?.errors) && data.errors.length > 0) {
    const messages = data.errors
      .map((e) => (typeof e === "string" ? e : e?.message))
      .filter(Boolean);
    if (messages.length > 0) {
      const unique = [...new Set(messages)];
      return unique.length > 1 && data.message === "Validation failed"
        ? unique.join(". ")
        : unique[0];
    }
  }

  if (typeof data?.message === "string" && data.message.trim()) {
    return data.message;
  }
  if (typeof data === "string" && data.trim()) {
    return data;
  }
  if (typeof error === "string" && error.trim()) {
    return error;
  }
  if (error?.code === "ECONNABORTED" || /timeout/i.test(error?.message || "")) {
    return "Request timed out. Please check your connection and try again.";
  }
  if (error?.message && !/Network Error/i.test(error.message)) {
    return error.message;
  }
  return fallback;
}

export default getErrorMessage;
