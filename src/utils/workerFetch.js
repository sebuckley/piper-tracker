import { auth, useFirebaseEmulators } from "../hooks/firebaseConfig";
import { DEV_API_BASE, PRODUCTION_API_BASE } from "../config/api";

const REQUEST_TIMEOUT_MS = 25000;

function withTimeoutSignal(options, timeoutMs = REQUEST_TIMEOUT_MS) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(new DOMException("Request timed out", "TimeoutError")), timeoutMs);
  const cleanup = () => clearTimeout(timeout);

  if (options.signal) {
    options.signal.addEventListener("abort", () => controller.abort(options.signal.reason), { once: true });
  }

  return { signal: controller.signal, cleanup };
}

function approvedWorkerTarget(url) {
  const target = new URL(url, globalThis.location?.origin || DEV_API_BASE);
  const allowedOrigins = [new URL(DEV_API_BASE).origin, new URL(PRODUCTION_API_BASE).origin];
  if (!allowedOrigins.includes(target.origin) || !target.pathname.startsWith("/api/")) {
    throw new Error("Refusing to send credentials to an unrecognized Worker endpoint.");
  }
  if (useFirebaseEmulators && target.origin === new URL(PRODUCTION_API_BASE).origin) {
    throw new Error("Firebase emulator credentials cannot be used with the production Worker.");
  }
  return target;
}

export async function workerFetch(url, options = {}, expectedUser) {
  const target = approvedWorkerTarget(url);
  const user = auth.currentUser;
  if (!user) throw new Error("Sign in before using the tracker service.");
  if (expectedUser && user !== expectedUser) throw new Error("The signed-in user changed. Please retry.");
  const token = await user.getIdToken();
  if (auth.currentUser !== user) throw new Error("The signed-in user changed. Please retry.");
  const headers = new Headers(options.headers);
  headers.set("Authorization", `Bearer ${token}`);
  const { timeoutMs = REQUEST_TIMEOUT_MS, ...fetchOptions } = options;
  const { signal, cleanup } = withTimeoutSignal(fetchOptions, timeoutMs);
  let response;
  try {
    response = await fetch(target.href, { ...fetchOptions, headers, redirect: "error", signal });
  } finally {
    cleanup();
  }
  if (!response.ok) console.error(`[Worker] Request failed (HTTP ${response.status}).`);
  return response;
}

export async function publicWorkerFetch(url, options = {}) {
  const target = approvedWorkerTarget(url);
  if (!["/api/registration/register", "/api/family/register"].includes(target.pathname)) {
    throw new Error("Unrecognized public Worker endpoint.");
  }
  const headers = new Headers(options.headers);
  headers.delete("Authorization");
  const { timeoutMs = REQUEST_TIMEOUT_MS, ...fetchOptions } = options;
  const { signal, cleanup } = withTimeoutSignal(fetchOptions, timeoutMs);
  try {
    return await fetch(target.href, { ...fetchOptions, headers, credentials: "omit", redirect: "error", signal });
  } finally {
    cleanup();
  }
}
