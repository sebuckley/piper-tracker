import { Link } from "react-router-dom";

const COLORS = {
  navy: "#1f2a44",
  purple: "#8b5cf6",
  purpleDark: "#7c3aed",
  purpleLight: "#f5f0ff",
  purpleBorder: "#e9ddff",
  green: "#15803d",
  muted: "#64748b",
  white: "#ffffff",
};

export default function SavingsGoalProgress({
  goal,
  progress,
  goalsPath,
  totalGoals = 1,
  currency = "GBP",
}) {
  if (!goal || !progress) return null;

  const percentage = Math.min(
    100,
    Math.max(0, Number(progress.percentage) || 0)
  );

  const completed = progress.completed;

  const formatMoney = (value) => {
    const number = Number(value) || 0;

    return new Intl.NumberFormat("en-GB", {
      style: "currency",
      currency,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(number);
  };

  return (
    <Link
      to={goalsPath}
      className="d-block text-decoration-none mb-3"
      style={{
        background: COLORS.white,
        border: `1px solid ${COLORS.purpleBorder}`,
        borderRadius: 12,
        padding: "12px 14px",
        color: COLORS.navy,
      }}
    >
      {/* TOP ROW */}
      <div className="d-flex align-items-center gap-2">
        {/* ICON */}
        <div
          style={{
            width: 36,
            height: 36,
            minWidth: 36,
            borderRadius: 10,
            background: COLORS.purpleLight,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontSize: 19,
          }}
          aria-hidden="true"
        >
          {goal.icon || "🎯"}
        </div>

        {/* GOAL NAME */}
        <div
          style={{
            flex: 1,
            minWidth: 0,
            color: COLORS.navy,
            fontSize: 14,
            fontWeight: 700,
            overflowWrap: "anywhere",
          }}
        >
          {goal.name || goal.title || "Savings goal"}
        </div>

        {/* PERCENTAGE */}
        <div
          style={{
            color: completed
              ? COLORS.green
              : COLORS.purpleDark,
            fontSize: 13,
            fontWeight: 700,
            whiteSpace: "nowrap",
          }}
        >
          {completed
            ? "✓ 100%"
            : `${Math.round(percentage)}%`}
        </div>
      </div>

      {/* PROGRESS BAR */}
      <div
        role="progressbar"
        aria-label="Savings goal progress"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(percentage)}
        style={{
          width: "100%",
          height: 6,
          background: COLORS.purpleLight,
          borderRadius: 20,
          overflow: "hidden",
          marginTop: 10,
        }}
      >
        <div
          style={{
            width: `${percentage}%`,
            height: "100%",
            background: completed
              ? COLORS.green
              : COLORS.purpleDark,
            borderRadius: 20,
            transition: "width 0.2s ease",
          }}
        />
      </div>

      {/* BOTTOM ROW */}
      <div
        className="d-flex justify-content-between align-items-center gap-2 mt-2"
        style={{
          fontSize: 12,
          color: COLORS.muted,
        }}
      >
        <span>
          {formatMoney(progress.saved)} saved
        </span>

        <span>
          Target {formatMoney(progress.target)}
          {totalGoals > 1 && (
            <span
              style={{
                color: COLORS.purpleDark,
                fontWeight: 600,
                marginLeft: 8,
              }}
            >
              +{totalGoals - 1} more
            </span>
          )}
        </span>
      </div>
    </Link>
  );
}