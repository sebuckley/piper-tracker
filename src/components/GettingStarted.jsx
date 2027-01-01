import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAppStore } from "../store/useAppStore";
import { getSetupSteps } from "../utils/setupSteps";

const cardStyle = {
  background: "white",
  border: "1px solid #e6e6e6",
  borderRadius: "16px",
  padding: "20px",
  textAlign: "left"
};

const primaryButton = {
  backgroundColor: "#b300ff", color: "white", fontWeight: 600, borderRadius: "10px", padding: "8px 18px"
};

  const gettingStartedKey = (uid) =>
    `piper.gettingStarted.dismissed.${uid}`;

  const inviteFamilyKey = (uid) =>
    `piper.inviteFamily.dismissed.${uid}`;

  function wasDismissed(key) {
    try {
      return window.localStorage.getItem(key) === "1";
    } catch {
      return false;
    }
  }

export function GettingStartedView({ steps, onDismiss }) {



  const completed = steps.filter(step => step.done).length;
  return (
    <section
  aria-labelledby="getting-started-heading"
  className="mb-4"
  style={cardStyle}
>
  <div className="d-flex justify-content-between align-items-start mb-2">
    <h3
      id="getting-started-heading"
      className="h4 mb-0"
      style={{
        color: "#1f2a44",
        fontWeight: 600
      }}
    >
      Getting Started
    </h3>

    <button
      type="button"
      aria-label="Dismiss"
      onClick={onDismiss}
      style={{
        background: "transparent",
        border: "none",
        color: "#666",
        fontSize: "24px",
        cursor: "pointer",
        lineHeight: 1,
        padding: 0
      }}
    >
      ×
    </button>
  </div>

      <p className="mb-3" style={{ color: "#666" }}>
        You're {completed} of {steps.length} steps complete.
      </p>
      <ul className="list-unstyled mb-0 d-flex flex-column gap-2">
        {steps.map(step => (
          <li key={step.key} className="d-flex align-items-center gap-2">
            <span aria-hidden="true">{step.done ? "☑" : "☐"}</span>
            {step.done
              ? <span style={{ color: "#666", textDecoration: "line-through" }}>{step.label}</span>
              : <Link to={step.to} style={{ color: "#b300ff", fontWeight: 600, textDecoration: "none" }}>{step.label} →</Link>}
            {step.done && <span className="visually-hidden">(done)</span>}
          </li>
        ))}
      </ul>
    </section>
  );
}

export function InviteFamilyCard({ onDismiss }) {
  return (
<section
  aria-labelledby="share-family-heading"
  className="mb-4"
  style={cardStyle}
>
  <div className="d-flex justify-content-between align-items-start mb-2">
    <h3
      id="share-family-heading"
      className="h4 mb-0"
      style={{
        color: "#1f2a44",
        fontWeight: 600
      }}
    >
      Share Piper Tracker with your family
    </h3>

    <button
      type="button"
      aria-label="Dismiss"
      onClick={onDismiss}
      style={{
        background: "transparent",
        border: "none",
        color: "#666",
        fontSize: "24px",
        cursor: "pointer",
        lineHeight: 1,
        padding: 0
      }}
    >
      ×
    </button>
  </div>
      <p className="mb-3" style={{ color: "#555" }}>
        Invite a partner, grandparent or carer to help celebrate achievements and track progress.
      </p>
      <Link to="/settings/family" className="btn" style={primaryButton}>Invite Family</Link>
    </section>
  );
}

export default function GettingStarted() {
  const behaviourLogs = useAppStore(s => s.behaviourLogs);
  const achievements = useAppStore(s => s.achievements);
  const sportsFeedback = useAppStore(s => s.sportsFeedback);
  const rewards = useAppStore(s => s.rewards);
  const bankAccounts = useAppStore(s => s.bankAccounts);
  const customEvents = useAppStore(s => s.customEvents);
  const familyMembers = useAppStore(s => s.familyMembers);
  const familyGroupId = useAppStore(s => s.familyGroupId);
  const isOwner = useAppStore(s => s.isOwner());
  const isViewer = useAppStore(s => s.isViewer());
  const loadCustomEvents = useAppStore(s => s.loadCustomEvents);
  const listFamilyInvitations = useAppStore(s => s.listFamilyInvitations);
  const uid = useAppStore(s => s.user?.uid);

  const [eventsChecked, setEventsChecked] = useState(false);
  const [pendingInvitations, setPendingInvitations] = useState(null);

  const [
  dismissedGettingStarted,
  setDismissedGettingStarted
] = useState(
  uid
    ? wasDismissed(
        gettingStartedKey(uid)
      )
    : false
);

const [dismissedInviteFamily,setDismissedInviteFamily] = useState(uid ? wasDismissed(inviteFamilyKey(uid)): false);



const dismissGettingStarted = () => {
  try {
    window.localStorage.setItem(
      gettingStartedKey(uid),
      "1"
    );
  } catch (error) {
    console.warn("Could not persist getting-started dismissal", error);
  }

  setDismissedGettingStarted(true);
};

const dismissInviteFamily = () => {
  try {
    window.localStorage.setItem(
      inviteFamilyKey(uid),
      "1"
    );
  } catch (error) {
    console.warn("Could not persist invitation dismissal", error);
  }

  setDismissedInviteFamily(true);
};

  const hasMultipleMembers = (familyMembers || []).length > 1;
  const lookupInvitations = isOwner && !isViewer && !hasMultipleMembers;

  // Events and invitations load asynchronously; wait so a finished setup doesn't flash the card.
  useEffect(() => {
    if (isViewer || !familyGroupId) return;
    let active = true;
    Promise.resolve(loadCustomEvents()).catch(() => {}).finally(() => { if (active) setEventsChecked(true); });
    return () => { active = false; };
  }, [isViewer, familyGroupId, loadCustomEvents]);

  useEffect(() => {
    if (!lookupInvitations || !familyGroupId) return;
    let active = true;
    Promise.resolve(listFamilyInvitations())
      .then(result => { if (active) setPendingInvitations((result?.invitations || []).length); })
      .catch(() => { if (active) setPendingInvitations(0); });
    return () => { active = false; };
  }, [lookupInvitations, familyGroupId, listFamilyInvitations]);

  if (isViewer || !eventsChecked) return null;
  if (lookupInvitations && pendingInvitations === null) return null;

  const steps = getSetupSteps({
    behaviourLogs, achievements, sportsFeedback, rewards, bankAccounts, customEvents, familyMembers,
    pendingInvitations: pendingInvitations || 0,
    canInvite: isOwner
  });
  const showShare = isOwner && !hasMultipleMembers && !pendingInvitations;

  return (
<>
  {steps.some(step => !step.done) &&
    !dismissedGettingStarted && (
      <GettingStartedView
        steps={steps}
        onDismiss={
          dismissGettingStarted
        }
      />
    )}

  {showShare &&
    !dismissedInviteFamily && (
      <InviteFamilyCard
        onDismiss={
          dismissInviteFamily
        }
      />
    )}
</>
  );
}
