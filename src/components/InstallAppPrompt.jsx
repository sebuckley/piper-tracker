import { useEffect, useState } from "react";
import { detectInstallPlatform } from "../utils/installPlatform";

const DISMISS_KEY = "piper-install-dismissed-v1";

function isStandalone() {
  return Boolean(
    typeof window !== "undefined" &&
    (window.matchMedia("(display-mode: standalone)").matches ||
      window.navigator.standalone === true)
  );
}

const INSTRUCTIONS = {
  ios: [
    "Open this page in Safari.",
    "Tap the Share button at the bottom of the screen.",
    "Scroll down and choose Add to Home Screen.",
    "Check the name, then tap Add.",
    "Open Piper Tracker from the new home-screen icon."
  ],
  android: [
    "Open this page in Chrome.",
    "Tap the three-dot menu in the top-right corner.",
    "Choose Install app or Add to Home screen.",
    "Confirm Install or Add.",
    "Open Piper Tracker from the home screen."
  ],
  desktop: [
    "Open Piper Tracker in Chrome or Edge.",
    "Click the install icon in the address bar, or open the browser menu.",
    "Choose Install Piper Tracker.",
    "Confirm the installation.",
    "Open Piper Tracker from the app shortcut."
  ]
};

function PlatformButton({ value, selected, onClick, children }) {
  return (
    <button
      type="button"
      className={`btn btn-sm ${selected ? "btn-primary" : "app-btn-secondary"}`}
      aria-pressed={selected}
      onClick={() => onClick(value)}
    >
      {children}
    </button>
  );
}

export default function InstallAppPrompt({ forceVisible = false, initiallyExpanded = false }) {
  const [installEvent, setInstallEvent] = useState(null);
  const [dismissed, setDismissed] = useState(
    () => typeof window !== "undefined" && localStorage.getItem(DISMISS_KEY) === "1"
  );
  const [installed, setInstalled] = useState(isStandalone);
  const [showInstructions, setShowInstructions] = useState(initiallyExpanded);
  const [platform, setPlatform] = useState(detectInstallPlatform);

  useEffect(() => {
    const onPrompt = (event) => {
      event.preventDefault();
      setInstallEvent(event);
    };
    const onInstalled = () => {
      setInstalled(true);
      setInstallEvent(null);
    };
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  if (installed || (dismissed && !forceVisible)) return null;

  const install = async () => {
    if (!installEvent) {
      setShowInstructions(true);
      return;
    }
    await installEvent.prompt();
    const result = await installEvent.userChoice;
    setInstallEvent(null);
    if (result.outcome === "accepted") setInstalled(true);
  };

  const dismiss = () => {
    localStorage.setItem(DISMISS_KEY, "1");
    setDismissed(true);
  };

  return (
    <section
      className="mb-4 p-3"
      aria-label="Install Piper Tracker"
      style={{
        border: "1px solid #e9ddff",
        borderRadius: 16,
        background: "#f9f5ff",
        textAlign: "left",
      }}
    >
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-3">
        <div>
          <strong style={{ color: "#1f2a44" }}>Install Piper Tracker</strong>
          <div className="small text-muted mt-1">
            Add a shortcut to your home screen for quicker access next time.
          </div>
        </div>
        <div className="d-flex gap-2">
          <button type="button" className="btn btn-sm btn-primary" onClick={install}>
            {installEvent ? "Install app" : "Show me how"}
          </button>
          <button type="button" className="btn btn-sm app-btn-secondary" onClick={dismiss}>
            Not now
          </button>
        </div>
      </div>
      {showInstructions && (
        <div className="alert alert-info mt-3 mb-0" role="status">
          <div className="fw-semibold mb-2">Choose your device</div>
          <div className="d-flex flex-wrap gap-2 mb-3">
            <PlatformButton value="ios" selected={platform === "ios"} onClick={setPlatform}>iPhone / iPad</PlatformButton>
            <PlatformButton value="android" selected={platform === "android"} onClick={setPlatform}>Android</PlatformButton>
            <PlatformButton value="desktop" selected={platform === "desktop"} onClick={setPlatform}>Computer</PlatformButton>
          </div>
          <ol className="mb-0 ps-3">
            {INSTRUCTIONS[platform].map((instruction) => (
              <li key={instruction} className="mb-1">{instruction}</li>
            ))}
          </ol>
        </div>
      )}
    </section>
  );
}
