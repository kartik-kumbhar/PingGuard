import { performance } from "node:perf_hooks";
import { validatePublicUrl } from "../utils/validateUrl.js";

const TIMEOUT_MS = 10_000;
const MAX_REDIRECTS = 5;
const MAX_BODY_BYTES = 1024 * 1024;

// Read a limited amount of response data.
// This avoids downloading unlimited response bodies.
const readLimitedText = async (response, maxBytes) => {
  if (!response.body) return "";

  const reader = response.body.getReader();
  const decoder = new TextDecoder();

  let result = "";
  let totalBytes = 0;

  try {
    while (true) {
      const { done, value } = await reader.read();

      if (done) break;

      const remaining = maxBytes - totalBytes;

      if (remaining <= 0) {
        await reader.cancel();
        break;
      }

      const chunk = value.subarray(0, remaining);

      result += decoder.decode(chunk, { stream: true });
      totalBytes += chunk.byteLength;

      if (chunk.byteLength < value.byteLength) {
        await reader.cancel();
        break;
      }

      if (totalBytes >= maxBytes) {
        await reader.cancel();
        break;
      }
    }

    result += decoder.decode();
    return result;
  } finally {
    reader.releaseLock();
  }
};

export const checkWebsite = async (url, expectedText = "") => {
  const startTime = performance.now();

  const controller = new AbortController();

  const timeout = setTimeout(() => {
    controller.abort();
  }, TIMEOUT_MS);

  let response = null;

  try {
    let currentUrl = await validatePublicUrl(url);

    for (let redirects = 0; ; redirects++) {
      const validatedUrl = await validatePublicUrl(currentUrl);

      response = await fetch(validatedUrl, {
        method: "GET",
        redirect: "manual",
        signal: controller.signal,
        headers: {
          "User-Agent": "PingGuard-Monitor/1.0",
          Accept: "*/*",
        },
      });

      // Handle redirects manually so every destination is validated.
      if ([301, 302, 303, 307, 308].includes(response.status)) {
        const location = response.headers.get("location");

        if (!location) {
          throw new Error("Redirect response has no location");
        }

        if (redirects >= MAX_REDIRECTS) {
          throw new Error("Too many redirects");
        }

        const nextUrl = new URL(location, validatedUrl);

        currentUrl = nextUrl.toString();

        await response.body?.cancel();

        continue;
      }

      break;
    }

    const statusCode = response.status;

    let expectedTextFound = true;

    if (expectedText) {
      const body = await readLimitedText(response, MAX_BODY_BYTES);

      expectedTextFound = body.includes(expectedText);
    } else {
      await response.body?.cancel();
    }

    const responseMs = Math.round(performance.now() - startTime);

    const up = statusCode < 400 && expectedTextFound;

    return {
      up,
      statusCode,
      responseMs,
      error: !up
        ? expectedTextFound
          ? `HTTP error: ${statusCode}`
          : "Expected text not found in response"
        : null,
    };
  } catch (error) {
    const responseMs = Math.round(performance.now() - startTime);

    const timedOut =
      error.name === "AbortError" || error.name === "TimeoutError";

    return {
      up: false,
      statusCode: response?.status ?? null,
      responseMs,
      error: timedOut
        ? "Request timed out"
        : error.message || "Website request failed",
    };
  } finally {
    clearTimeout(timeout);
  }
};
