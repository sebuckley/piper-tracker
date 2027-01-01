import { useEffect, useState } from "react";
import { workerFetch } from "../utils/workerFetch";
import { API_BASE } from "../config/api";

export default function useProfileImage(reference = "") {
  const [url, setUrl] = useState("");

  useEffect(() => {
    if (!reference) {
      queueMicrotask(() => setUrl(""));
      return;
    }
    if (/^(?:blob:|data:|https?:\/\/)/i.test(reference)) {
      queueMicrotask(() => setUrl(reference));
      return;
    }
    let active = true;
    let objectUrl = "";
    (async () => {
      try {
        const response = await workerFetch(`${API_BASE}${reference}`);
        if (!response.ok) throw new Error(`Image failed (HTTP ${response.status}).`);
        objectUrl = URL.createObjectURL(await response.blob());
        if (active) setUrl(objectUrl);
      } catch {
        if (active) setUrl("");
      }
    })();
    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [reference]);

  return url;
}
