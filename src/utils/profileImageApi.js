import { workerFetch } from "./workerFetch";
import { API_BASE } from "../config/api";

export async function uploadProfileImage(type, id, file) {
  const response = await workerFetch(
    `${API_BASE}/api/profile-images/${type}/${encodeURIComponent(id)}`,
    {
      method: "PUT",
      headers: { "Content-Type": file.type },
      body: file,
    }
  );
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(result.error || "Could not upload the image.");
  return result.avatarUrl || "";
}

export async function removeProfileImage(type, id) {
  const response = await workerFetch(
    `${API_BASE}/api/profile-images/${type}/${encodeURIComponent(id)}`,
    { method: "DELETE" }
  );
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(result.error || "Could not remove the image.");
}
