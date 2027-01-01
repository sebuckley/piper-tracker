import { useState } from "react";
import { Link } from "react-router-dom";
import { useAppStore } from "../store/useAppStore";
import ActivityCard from "./activity/ActivityComponent";
import { ACHIEVEMENT_HELP, BEHAVIOUR_HELP } from "../utils/uxCopy";

const primaryStyle = {
  backgroundColor: "#b300ff", color: "white", fontWeight: 700,
  borderRadius: "10px", padding: "10px 20px"
};

function StarsPage({ title, children }) {
  return (
    <div className="container" style={{ maxWidth: "1200px" }}>
      <nav aria-label="Breadcrumb"   className="mb-3"
  style={{ fontSize: "18px", fontWeight: 600, textAlign: "left" }}>
        <Link to="/stars"     style={{
      color: "#b300ff",
      fontWeight: 600,
      textDecoration: "none"
    }}
  >Stars</Link>   <span style={{ color: "#1f2a44", margin: "0 8px" }}>/</span> <span style={{ color: "#1f2a44" }}>{title}</span>
      </nav>
      <h2 className="h3 mb-4 text-center" style={{ color: "#b300ff", fontWeight: 700 }}>{title}</h2>
      {children}
    </div>
  );
}

export function StarsHome() {
  const isViewer = useAppStore((s) => s.isViewer());
  const balance = useAppStore((s) => s.starBalance);

  return (
    <div
      className="container"
      style={{ maxWidth: "1200px" }}
    >
      <div
        className="mb-3"
        style={{
          fontSize: "18px",
          fontWeight: 600,
          textAlign: "left",
        }}
      >
        <span style={{ color: "#1f2a44" }}>
          Stars
        </span>
      </div>

      <h2
        className="h3 mb-4 text-center"
        style={{
          color: "#b300ff",
          fontWeight: 700,
        }}
      >
        Stars
      </h2>

      <div
        className="mb-4"
        style={{
          background: "#f8edff",
          border: "2px solid #b300ff",
          borderRadius: "16px",
          padding: "24px",
          textAlign: "center",
        }}
      >
        <div
          style={{
            fontSize: "0.95rem",
            color: "#666",
            marginBottom: "8px",
          }}
        >
          Current Star Balance
        </div>

        <div
          style={{
            fontSize: "2.5rem",
            fontWeight: 700,
            color: "#b300ff",
          }}
        >
          ⭐ {balance}
        </div>
      </div>

      {!isViewer && (
        <>
          <h3
            className="h4 mb-3"
            style={{
              color: "#1f2a44",
              fontWeight: 600,
            }}
          >
            Give Recognition
          </h3>

          <div className="mb-3">
            <Link
              to="/stars/give"
              className="btn app-btn-secondary"
            >
              Choose recognition type
            </Link>
          </div>

          <div className="row g-3 mb-4">
            <div className="col-md-4">
              <Link
                to="/behaviour?add=1"
                className="btn w-100"
                style={primaryStyle}
              >
                😊 Behaviour
              </Link>
            </div>

            <div className="col-md-4">
              <Link
                to="/achievement?add=1"
                className="btn w-100"
                style={primaryStyle}
              >
                🏆 Achievement
              </Link>
            </div>

            <div className="col-md-4">
              <Link
                to="/stars/sports/feedback"
                className="btn w-100"
                style={primaryStyle}
              >
                ⚽ Sports Feedback
              </Link>
            </div>
          </div>
        </>
      )}

      <h3
        className="h4 mb-3"
        style={{
          color: "#1f2a44",
          fontWeight: 600,
        }}
      >
        Recognition Guidance
      </h3>

      <div
        className="mb-4"
        style={{
          background: "#fff",
          border: "1px solid #e6e6e6",
          borderRadius: "16px",
          padding: "16px",
        }}
      >
        <p>
          <strong>{BEHAVIOUR_HELP.title}</strong>
          <br />
          {BEHAVIOUR_HELP.description}
        </p>

        <p className="mb-0">
          <strong>{ACHIEVEMENT_HELP.title}</strong>
          <br />
          {ACHIEVEMENT_HELP.description}
        </p>
      </div>

      <h3
        className="h4 mb-3"
        style={{
          color: "#1f2a44",
          fontWeight: 600,
        }}
      >
        Reports & History
      </h3>

      <div className="d-flex flex-wrap gap-2">
        <Link
          to="/stars/all"
          className="btn app-btn-secondary"
        >
          Recognition History
        </Link>

        <Link
          to="/stars/summary"
          className="btn app-btn-secondary"
        >
          Recognition Summary
        </Link>

        <Link
          to="/stars/sports/history"
          className="btn app-btn-secondary"
        >
          Sports History
        </Link>

        <Link
          to="/behaviour"
          className="btn app-btn-secondary"
        >
          Behaviour Log
        </Link>

        <Link
          to="/achievement"
          className="btn app-btn-secondary"
        >
          Achievement Log
        </Link>
      </div>
    </div>
  );
}

export function GiveStar() {
  const options = [
    { to: "/behaviour?add=1", title: "😊 Behaviour", examples: `${BEHAVIOUR_HELP.description} ${BEHAVIOUR_HELP.examples}` },
    { to: "/achievement?add=1", title: "🏆 Achievement", examples: `${ACHIEVEMENT_HELP.description} ${ACHIEVEMENT_HELP.examples}` },
    { to: "/stars/sports/feedback", title: "⚽ Sport / Activity", examples: "Match performance, gymnastics progress, swimming or training effort" }
  ];
  return (
    <StarsPage title="Give a Star">
      <h3 className="h4 mb-3">What would you like to recognise?</h3>
      <div className="row g-3">
        {options.map(option => (
          <div className="col-12 col-md-4" key={option.to}>
            <Link to={option.to} className="btn app-btn-secondary w-100 h-100 text-start p-3">
              <strong className="d-block mb-2">{option.title}</strong>
              <span>{option.examples}</span>
            </Link>
          </div>
        ))}
      </div>
    </StarsPage>
  );
}

export function SportsRecognition({ kind }) {
  const sports = useAppStore(s => s.sportsClasses);
  const isViewer = useAppStore(s => s.isViewer());
  const isFeedback = kind === "feedback";
  return (
    <StarsPage title={isFeedback ? "Sports Feedback" : "Sports History"}>
      <p>Choose a sport or activity.</p>
      {sports.length === 0 && (
        <p>No sports or activities have been added yet. {!isViewer && <Link to="/sports/add">Add a sport or activity</Link>}</p>
      )}
      <div className="d-flex flex-column gap-2">
        {sports.map(sport => (
          <Link key={sport.id} className="btn app-btn-secondary text-start"
            to={`/sports/${encodeURIComponent(sport.templateId)}/${isFeedback ? "feedback" : "history"}`}>
            {sport.name}
          </Link>
        ))}
      </div>
      <p className="mt-3"><Link to="/sports">View all Sports &amp; Activities</Link></p>
    </StarsPage>
  );
}

function matchesPeriod(value, period, start, end) {
  if (period === "all") return true;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return false;
  const now = new Date();
  if (period === "today") return date >= new Date(now.getFullYear(), now.getMonth(), now.getDate());
  if (period === "last7") return date >= new Date(now.getFullYear(), now.getMonth(), now.getDate() - 7);
  if (period === "month") return date >= new Date(now.getFullYear(), now.getMonth(), 1);
  if (period === "year") return date >= new Date(now.getFullYear(), 0, 1);
  const startDate = start ? new Date(`${start}T00:00:00`) : null;
  const endDate = end ? new Date(`${end}T00:00:00`) : null;
  if (endDate) endDate.setDate(endDate.getDate() + 1);
  return (!startDate || date >= startDate) && (!endDate || date < endDate);
}

function PeriodFilter({
  period,
  setPeriod,
  start,
  setStart,
  end,
  setEnd
}) {
  const options = [
    ["all", "All Time"],
    ["today", "Today"],
    ["last7", "Last 7 Days"],
    ["month", "This Month"],
    ["year", "This Year"],
    ["custom", "Custom Range"]
  ];

  return (
    <div className="mb-4">
      <div className="d-flex gap-2 flex-wrap mb-3">
        {options.map(([key, label]) => (
          <button
            key={key}
            type="button"
            className="btn"
            style={{
              background:
                period === key
                  ? "#b300ff"
                  : "#fff",
              color:
                period === key
                  ? "#fff"
                  : "#1f2a44",
              borderRadius: "10px",
              border:
                period === key
                  ? "2px solid #b300ff"
                  : "1px solid #dcdcdc",
              fontWeight: 600,
              padding: "6px 14px",
            }}
            onClick={() => setPeriod(key)}
          >
            {label}
          </button>
        ))}
      </div>

      {period === "custom" && (
        <div className="d-flex gap-3 flex-wrap">
          <input
            type="date"
            className="form-control"
            value={start}
            onChange={(e) =>
              setStart(e.target.value)
            }
            style={{
              borderRadius: "12px",
              maxWidth: "200px",
            }}
          />

          <input
            type="date"
            className="form-control"
            value={end}
            onChange={(e) =>
              setEnd(e.target.value)
            }
            style={{
              borderRadius: "12px",
              maxWidth: "200px",
            }}
          />
        </div>
      )}
    </div>
  );
}

function usePeriod() {
  const [period, setPeriod] = useState("all");
  const [start, setStart] = useState("");
  const [end, setEnd] = useState("");
  return { period, setPeriod, start, setStart, end, setEnd };
}

export function AllRecognition() {
  const behaviour = useAppStore(s => s.behaviourLogs);
  const achievements = useAppStore(s => s.achievements);
  const choreRecords = useAppStore(s => s.choreRecords);
  const [type, setType] = useState("all");
  const range = usePeriod();

  const entries = [
    ...behaviour.map(entry => ({ ...entry, type: "Behaviour", title: entry.category })),
    ...achievements.map(entry => ({ ...entry, type: "Achievement" })),
    ...choreRecords.map(entry => ({ ...entry, type: "Chore", title: entry.choreTitle, icon: entry.choreIcon }))
  ].filter(entry =>
    (type === "all" || entry.type === type) &&
    matchesPeriod(entry.date, range.period, range.start, range.end)
  ).sort((a, b) => (new Date(b.date).getTime() || 0) - (new Date(a.date).getTime() || 0));

  return (
    <StarsPage title="All Recognition">
      <p>Behaviour and achievement records, including stars awarded through sports feedback.</p>
      <label htmlFor="recognition-type" className="form-label">Recognition type</label>
      <PeriodFilter {...range} />
      <div className="d-flex gap-2 flex-wrap mb-4">
        {[
          ["all", "All"],
          ["Behaviour", "😊 Behaviour"],
          ["Achievement", "🏆 Achievement"],
          ["Feedback", "⚽ Sports Feedback"],
          ["Redeemed", "🎁 Redeemed"],
          ["Chore", "🧹 Chore"],
        ].map(([key, label]) => (
          <button
            key={key}
            type="button"
            className="btn"
            style={{
              background:
                type === key ? "#b300ff" : "#fff",
              color:
                type === key ? "#fff" : "#1f2a44",
              borderRadius: "10px",
              border:
                type === key
                  ? "2px solid #b300ff"
                  : "1px solid #dcdcdc",
              fontWeight: 600,
              padding: "6px 14px",
            }}
            onClick={() => setType(key)}
          >
            {label}
          </button>
        ))}
      </div>
      {entries.length === 0 && <p>No recognition found for this selection.</p>}
      {entries.map(entry => <ActivityCard key={`${entry.type}-${entry.id}`} activity={entry} />)}
    </StarsPage>
  );
}

export function RecognitionSummary() {
  const behaviour = useAppStore((s) => s.behaviourLogs);
  const achievements = useAppStore((s) => s.achievements);
  const rewards = useAppStore((s) => s.rewardLogs);
  const balance = useAppStore((s) => s.starBalance);

  const range = usePeriod();

  const inRange = (entry) =>
    matchesPeriod(
      entry.date,
      range.period,
      range.start,
      range.end
    );

  const behaviourStars = behaviour
    .filter(inRange)
    .reduce(
      (sum, entry) => sum + Number(entry.stars ?? 0),
      0
    );

  const achievementStars = achievements
    .filter(inRange)
    .reduce(
      (sum, entry) => sum + Number(entry.stars ?? 0),
      0
    );

  const redeemed = rewards
    .filter(inRange)
    .reduce(
      (sum, entry) =>
        sum + Number(entry.cost ?? entry.stars ?? 0),
      0
    );

  const netChange =
    behaviourStars +
    achievementStars -
    redeemed;

  const summaryCards = [
    {
      title: "Current Balance",
      value: balance,
      icon: "⭐",
      color: "#b300ff",
    },
    {
      title: "Behaviour Stars",
      value: behaviourStars,
      icon: "😊",
      color: "#28a745",
    },
    {
      title: "Achievement Stars",
      value: achievementStars,
      icon: "🏆",
      color: "#f5b800",
    },
    {
      title: "Redeemed",
      value: redeemed,
      icon: "🎁",
      color: "#dc3545",
    },
    {
      title: "Net Change",
      value: netChange,
      icon: "📈",
      color: "#1f2a44",
    },
  ];

  return (
    <StarsPage title="Recognition Summary">
      <div
        style={{
          textAlign: "left",
        }}
        className="mb-4"
      >
        <h3
          className="h4 mb-3"
          style={{
            color: "#1f2a44",
            fontWeight: 600,
          }}
        >
          Filter Summary
        </h3>

        <PeriodFilter {...range} />
      </div>

      <div className="row g-3 mb-4">
        {summaryCards.map((card) => (
          <div
            key={card.title}
            className="col-12 col-sm-6 col-lg-4"
          >
            <div
              style={{
                background: "#fff",
                border: "1px solid #e6e6e6",
                borderRadius: "16px",
                padding: "20px",
                height: "100%",
              }}
            >
              <div
                style={{
                  fontSize: "0.95rem",
                  color: "#666",
                  marginBottom: "10px",
                  fontWeight: 600,
                }}
              >
                {card.icon} {card.title}
              </div>

              <div
                style={{
                  fontSize: "2rem",
                  fontWeight: 700,
                  color: card.color,
                }}
              >
                {card.value}
              </div>

              <div
                style={{
                  color: "#777",
                  marginTop: "4px",
                  fontSize: "0.9rem",
                }}
              >
                stars
              </div>
            </div>
          </div>
        ))}
      </div>

      <div
        className="mb-4"
        style={{
          background: "#fff",
          border: "1px solid #e6e6e6",
          borderRadius: "16px",
          padding: "16px",
        }}
      >
        <h3
          className="h4 mb-3"
          style={{
            color: "#1f2a44",
            fontWeight: 600,
          }}
        >
          About This Summary
        </h3>

        <p
          style={{
            color: "#555",
            marginBottom: 0,
          }}
        >
          Sports feedback awards are included within
          behaviour stars. Current balance reflects the
          saved tracker balance rather than a reconstructed
          total from this report.
        </p>
      </div>


    </StarsPage>
  );
}
