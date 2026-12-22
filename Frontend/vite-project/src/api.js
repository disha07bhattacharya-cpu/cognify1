
const API_URL = (import.meta.env.VITE_API_URL || "http://localhost:5000").replace(/\/$/, "");

export class ApiError extends Error {
  constructor(message, status = 0) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

export async function api(path, options = {}) {
  const { body, headers, ...fetchOptions } = options;

  const requestHeaders = new Headers(headers);
  let requestBody = body;

  // Convert normal JavaScript objects into JSON
  if (body !== undefined && !(body instanceof FormData)) {
    requestHeaders.set("Content-Type", "application/json");
    requestBody = JSON.stringify(body);
  }

  let response;

  try {
    response = await fetch(`${API_URL}${path}`, {
      ...fetchOptions,
      body: requestBody,
      credentials: "include",
      headers: requestHeaders,
    });
  } catch (error) {
    throw new ApiError(
      "Could not connect to the backend. Check whether the backend is running.",
      0
    );
  }

  const responseText = await response.text();
  let result = {};

  if (responseText) {
    try {
      result = JSON.parse(responseText);
    } catch {
      throw new ApiError(
        `The API returned an unreadable response (HTTP ${response.status}).`,
        response.status
      );
    }
  }

  if (!response.ok || result?.success === false) {
    throw new ApiError(
      result?.message || `The request failed (HTTP ${response.status}).`,
      response.status
    );
  }

  return result;
}

export function getErrorMessage(error) {
  if (error instanceof ApiError) {
    return error.status === 0
      ? "Could not reach the backend. Check that the API and database are running."
      : error.message;
  }

  return error?.message || "Something went wrong. Please try again.";
}
