import { useEffect, useRef } from "react";
import { useAppStore } from "../store/useAppStore";
import { workerFetch } from "../utils/workerFetch";
import { API_BASE } from "../config/api";
import { APP_VERSION } from "../config/app";

const INTERVAL_MS = 10 * 60 * 1000;
const MIN_INTERVAL_MS = 60 * 1000;

export default function useActivityHeartbeat(enabled) {
  const user = useAppStore(state => state.user);
  const deviceId = useAppStore(state => state.deviceId);
  const lastSent = useRef(0);

  useEffect(() => {
    if (!enabled || !user || !deviceId) return;
    let stopped = false;

    const send = async () => {
      if (
        stopped ||
        typeof document !== "undefined" && document.visibilityState !== "visible" ||
        Date.now() - lastSent.current < MIN_INTERVAL_MS
      ) return;
      lastSent.current = Date.now();
      try {
        await workerFetch(`${API_BASE}/api/activity/heartbeat`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            deviceId,
            appVersion: APP_VERSION
          })
        });
      } catch (error) {
        console.warn("[Activity] Heartbeat failed", error);
      }
    };

    const onVisible = () => send();
    const interval = window.setInterval(send, INTERVAL_MS);
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("focus", onVisible);
    send();
    return () => {
      stopped = true;
      window.clearInterval(interval);
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("focus", onVisible);
    };
  }, [deviceId, enabled, user]);
}
