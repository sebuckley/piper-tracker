import { API_BASE } from "../config/api";
import { publicWorkerFetch, workerFetch } from "./workerFetch";

export async function familyRequest(operation, body, isPublic = false) {
  let response;
  try {
    response = await (isPublic ? publicWorkerFetch : workerFetch)(`${API_BASE}/api/family/${operation}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body)
    });
  } catch (error) {
    if (operation === "register") {
      throw new Error("Account creation could not be confirmed. Try signing in, or ask the owner for help before retrying.", { cause: error });
    }
    throw error;
  }
  let data;
  try {
    data = await response.json();
  } catch (error) {
    throw new Error("The family service returned an invalid response.", { cause: error });
  }
  if (!response.ok) throw new Error(typeof data?.error === "string" ? data.error : "The family service could not complete the request.");
  return data;
}
