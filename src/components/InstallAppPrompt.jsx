import { useEffect, useState } from "react";

const DISMISS_KEY = "piper-install-dismissed-v1";

function isStandalone() {
  return Boolean(
    typeof window !== "undefined" &&
    (window.matchMedia("(display-mode: standalone)").matches ||
      window.navigator.standalone === true)
  );
}

function platformInstructions() {
  if (typeof navigator === "undefined") return "";
  const agent = navigator.userAgent.toLowerCase();
  if (/iphone|ipad|ipod/.test(agent)) {
    return "Tap Share, then Add to Home Screen.";
  }
  if (/android/.test(agent)) {
    return "Open the browser menu, then choose Install app or Add to Home screen.";
  }
  return "Use the install icon in the address bar or browser menu.";
}

export default function InstallAppPrompt() {
  const [installEvent, setInstallEvent] = useState(null);
  const [dismissed, setDismissed] = useState(
    () => typeof window !== "undefined" && localStorage.getItem(DISMISS_KEY) === "1"
  );
  const [installed, setInstalled] = useState(isStandalone);
  const [showInstructions, setShowInstructions] = useState(false);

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

  if (installed || dismissed) return null;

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
          {platformInstructions()}
        </div>
      )}
    </section>
  );
}
