import { workerFetch } from "../../utils/workerFetch";
import { DEV_API_BASE, PRODUCTION_API_BASE } from "../../config/api";

export function getAdminEnvironment(search, isDevelopment = import.meta.env.DEV) {
  const value = new URLSearchParams(search).get("environment");
  if (isDevelopment && value !== null && value !== "development" && value !== "production") {
    return { environment: "", apiBase: "", query: "", invalid: true };
  }
  const environment = isDevelopment ? value || "development" : "production";
  return {
    environment,
    apiBase: environment === "production" ? PRODUCTION_API_BASE : DEV_API_BASE,
    query: `?environment=${environment}`
  };
}

export async function adminRequest(apiBase, path, options) {
  let response;
  try {
    response = await workerFetch(`${apiBase}${path}`, options);
  } catch (error) {
    if (apiBase === DEV_API_BASE &&
        (error instanceof TypeError || /fetch|network/i.test(error?.message || ""))) {
      throw new Error(
        `Cannot reach the local Worker at ${DEV_API_BASE}. Start it with npm run worker:dev:emulators, then retry.`,
        { cause: error }
      );
    }
    throw error;
  }
  if (!response.ok) {
    throw new Error(`${options?.method || "GET"} ${path} failed (HTTP ${response.status}).`);
  }
  return response;
}

export async function getAdminList(apiBase, path, signal) {
  const response = await adminRequest(apiBase, path, { signal });
  const data = await response.json();
  if (!Array.isArray(data)) throw new Error(`${path} returned an invalid list.`);
  return data;
}
