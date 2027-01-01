import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useAppStore } from "../../store/useAppStore";

/* =========================================================
   DESIGN
========================================================= */

const C = {
  navy: "#1f2a44",
  purple: "#8b5cf6",
  purpleDark: "#7c3aed",
  purpleLight: "#f5f0ff",
  purpleBorder: "#e9ddff",
  white: "#ffffff",
  border: "#e5e7eb",
  muted: "#64748b",
  green: "#15803d",
  greenLight: "#f0fdf4",
  amber: "#92400e",
  amberLight: "#fffbeb",
  red: "#b91c1c",
  redLight: "#fef2f2",
};

const EMPTY = [];

const money = (value) =>
  new Intl.NumberFormat("en-GB", {
    style: "currency",
    currency: "GBP",
  }).format(Number(value) || 0);

function dateKey(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function isDue(chore, date) {
  const key = dateKey(date);

  if (chore.active === false) return false;
  if (chore.createdDate && key < chore.createdDate) return false;

  if (chore.frequency === "daily") return true;

  if (chore.frequency === "weekly") {
    return (
      Array.isArray(chore.days) &&
      chore.days.some(
        (day) => Number(day) === date.getDay()
      )
    );
  }

  if (chore.frequency === "once") {
    return chore.dueDate === key;
  }

  return false;
}

/* =========================================================
   DASHBOARD CHORES
========================================================= */

export default function DashboardChores() {
  const activeChild = useAppStore(
    (state) => state.activeChild
  );

  const isViewer = useAppStore(
    (state) => state.isViewer()
  );

  const loadingData = useAppStore(
    (state) => state.loadingData
  );

  const loadedTrackerChildId = useAppStore(
    (state) => state.loadedTrackerChildId
  );

  const allChores = useAppStore(
    (state) => state.chores ?? EMPTY
  );

  const allRecords = useAppStore(
    (state) => state.choreRecords ?? EMPTY
  );

  const completeChore = useAppStore(
    (state) => state.completeChore
  );

  const approveChore = useAppStore(
    (state) => state.approveChore
  );

  const rejectChore = useAppStore(
    (state) => state.rejectChore
  );

  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const today = new Date();
  const todayKey = dateKey(today);

  const ready =
    Boolean(activeChild) &&
    !loadingData &&
    loadedTrackerChildId === activeChild;

  /* ---------------------------------------------------------
     TODAY'S CHORES
  --------------------------------------------------------- */

  const todayChores = useMemo(
    () =>
      allChores.filter(
        (chore) =>
          chore.childId === activeChild &&
          isDue(chore, today)
      ),
    [allChores, activeChild, todayKey]
  );

  const todayRecords = useMemo(
    () =>
      allRecords.filter(
        (record) =>
          record.childId === activeChild &&
          record.date === todayKey
      ),
    [allRecords, activeChild, todayKey]
  );

  const getRecord = (choreId) =>
    todayRecords.find(
      (record) => record.choreId === choreId
    );

  const completedCount = todayChores.filter(
    (chore) =>
      getRecord(chore.id)?.status === "completed"
  ).length;

  const pendingCount = todayChores.filter(
    (chore) =>
      getRecord(chore.id)?.status === "pending"
  ).length;

  const progress = todayChores.length
    ? Math.round(
        (completedCount / todayChores.length) * 100
      )
    : 0;

  /* ---------------------------------------------------------
     ACTIONS
  --------------------------------------------------------- */

  const showResult = (result, successMessage) => {
    if (!result?.ok) {
      setError(
        result?.error ||
        "Unable to update this chore."
      );
      setMessage("");
      return;
    }

    setError("");
    setMessage(successMessage);
  };

  const handleComplete = (chore) => {
    if (!ready) return;

    showResult(
      completeChore(chore.id, todayKey),
      chore.approvalRequired
        ? "Chore submitted for approval."
        : "Well done! Chore completed."
    );
  };

  const handleApprove = (chore) => {
    if (!ready || isViewer) return;

    showResult(
      approveChore(chore.id, todayKey),
      "Chore approved."
    );
  };

  const handleReject = (chore) => {
    if (!ready || isViewer) return;

    showResult(
      rejectChore(chore.id, todayKey),
      "Chore returned for another attempt."
    );
  };

  /* ---------------------------------------------------------
     RENDER
  --------------------------------------------------------- */

  if (!activeChild) return null;

  return (
    <section
      style={{
        background: C.white,
        border: `1px solid ${C.border}`,
        borderRadius: 18,
        padding: 20,
        boxShadow: "0 3px 14px rgba(31,42,68,0.04)",
        margin: "20px 0",
      }}
    >
      {/* HEADER */}

      <div className="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-3">
        <div>
          <h2
            className="h5 mb-1"
            style={{
              color: C.navy,
              fontWeight: 750,
            }}
          >
            🧹 Today's Chores
          </h2>

          <p
            className="small mb-0"
            style={{ color: C.muted }}
          >
            Your responsibilities for today.
          </p>
        </div>

        <Link
          to="/chores"
          className="btn btn-sm app-btn-secondary"
        >
          View All →
        </Link>
      </div>

      {!ready ? (
        <p
          className="small mb-0"
          style={{ color: C.muted }}
        >
          Loading today's chores...
        </p>
      ) : (
        <>
          {/* PROGRESS */}

          <div
            style={{
              background: C.purpleLight,
              border: `1px solid ${C.purpleBorder}`,
              borderRadius: 13,
              padding: 14,
              marginBottom: 16,
            }}
          >
            <div className="d-flex justify-content-between align-items-center mb-2">
              <span
                className="small fw-semibold"
                style={{ color: C.navy }}
              >
                Today's Progress
              </span>

              <span
                className="small fw-semibold"
                style={{ color: C.purpleDark }}
              >
                {completedCount} / {todayChores.length}
              </span>
            </div>

            <div
              role="progressbar"
              aria-label="Today's chore progress"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={progress}
              style={{
                height: 10,
                background: "#e9e5f3",
                borderRadius: 20,
                overflow: "hidden",
              }}
            >
              <div
                style={{
                  width: `${progress}%`,
                  height: "100%",
                  background: C.purpleDark,
                  borderRadius: 20,
                }}
              />
            </div>

            {pendingCount > 0 && (
              <div
                className="small mt-2"
                style={{ color: C.muted }}
              >
                ⏳ {pendingCount} awaiting parent approval
              </div>
            )}
          </div>

          {/* FEEDBACK */}

          {error && (
            <div
              role="alert"
              className="small mb-3"
              style={{
                background: C.redLight,
                color: C.red,
                padding: 12,
                borderRadius: 10,
              }}
            >
              {error}
            </div>
          )}

          {message && (
            <div
              role="status"
              className="small mb-3"
              style={{
                background: C.greenLight,
                color: C.green,
                padding: 12,
                borderRadius: 10,
              }}
            >
              {message}
            </div>
          )}

          {/* CHORE LIST */}

          {todayChores.length === 0 ? (
            <div
              className="text-center"
              style={{
                padding: "24px 12px",
                color: C.muted,
              }}
            >
              <div
                style={{ fontSize: 32 }}
                aria-hidden="true"
              >
                🎉
              </div>

              <p className="small mb-0 mt-2">
                No chores scheduled for today.
              </p>
            </div>
          ) : (
            <div className="d-flex flex-column gap-2">
              {todayChores.map((chore) => {
                const record = getRecord(chore.id);
                const status = record?.status || "todo";

                const completed =
                  status === "completed";

                const pending =
                  status === "pending";

                return (
                  <div
                    key={chore.id}
                    className="d-flex flex-wrap align-items-center justify-content-between gap-3"
                    style={{
                      background: completed
                        ? C.greenLight
                        : C.white,
                      border: `1px solid ${
                        completed
                          ? "#bbf7d0"
                          : C.border
                      }`,
                      borderRadius: 12,
                      padding: "12px 14px",
                    }}
                  >
                    {/* CHORE DETAILS */}

                    <div className="d-flex align-items-center gap-3" style={{ flex: "1 1 180px", minWidth: 0 }}>
                      <span
                        style={{
                          fontSize: 27,
                          flexShrink: 0,
                        }}
                      >
                        {chore.icon || "🧹"}
                      </span>

                      <div style={{ minWidth: 0 }}>
                        <div
                          className="fw-semibold"
                          style={{
                            color: C.navy,
                            textDecoration: completed
                              ? "line-through"
                              : "none",
                          }}
                        >
                          {chore.title}
                        </div>

                        <div
                          className="small"
                          style={{ color: C.muted }}
                        >
                          {chore.rewardType === "stars"
                            ? `⭐ ${chore.rewardAmount} stars`
                            : chore.rewardType === "money"
                            ? `💷 ${money(chore.rewardAmount)}`
                            : "No reward"}
                        </div>
                      </div>
                    </div>

                    {/* ACTIONS */}

                    <div className="d-flex flex-wrap align-items-center gap-2">
                      {completed ? (
                        <span
                          className="small fw-semibold"
                          style={{ color: C.green }}
                        >
                          ✓ Done
                        </span>
                      ) : pending ? (
                        isViewer ? (
                          <span
                            className="small fw-semibold"
                            style={{ color: C.amber }}
                          >
                            ⏳ Awaiting approval
                          </span>
                        ) : (
                          <>
                            <button
                              type="button"
                              className="btn btn-sm"
                              style={{
                                background: C.purpleDark,
                                color: C.white,
                                borderRadius: 9,
                                fontWeight: 600,
                              }}
                              onClick={() => handleApprove(chore)}
                            >
                              Approve
                            </button>

                            <button
                              type="button"
                              className="btn btn-sm app-btn-secondary"
                              onClick={() => handleReject(chore)}
                            >
                              Try Again
                            </button>
                          </>
                        )
                      ) : (
                        <button
                          type="button"
                          className="btn btn-sm"
                          style={{
                            background: C.purpleDark,
                            color: C.white,
                            borderRadius: 9,
                            fontWeight: 600,
                          }}
                          onClick={() => handleComplete(chore)}
                        >
                          ✓ I've Done It
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}
    </section>
  );
}