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
      <nav aria-label="Breadcrumb" className="mb-3">
        <Link to="/stars">Stars</Link> / {title}
      </nav>
      <h2 className="h3 mb-4 text-center" style={{ color: "#b300ff", fontWeight: 700 }}>{title}</h2>
      {children}
    </div>
  );
}

export function StarsHome() {
  const isViewer = useAppStore(s => s.isViewer());
  return (
    <div className="container" style={{ maxWidth: "1200px" }}>
      <h2 className="h3 mb-4 text-center" style={{ color: "#b300ff", fontWeight: 700 }}>Stars</h2>
      {!isViewer && (
        <div className="text-center mb-4">
          <Link className="btn" style={primaryStyle} to="/stars/give">⭐ Give a Star</Link>
        </div>
      )}
      <section className="mb-4" aria-labelledby="recognition-heading">
        <h3 id="recognition-heading" className="h4">Recognition</h3>
        <p className="mb-3" style={{ color: "#555" }}>
          <strong>{BEHAVIOUR_HELP.title}</strong> – {BEHAVIOUR_HELP.description} Examples: {BEHAVIOUR_HELP.examples}<br />
          <strong>{ACHIEVEMENT_HELP.title}</strong> – {ACHIEVEMENT_HELP.description} Examples: {ACHIEVEMENT_HELP.examples}
        </p>
        {!isViewer && (
          <p className="mb-3" style={{ color: "#555" }}>
            Behaviours and achievements can be customised to suit your family:{" "}
            <Link to="/settings/behaviour" style={{ color: "#b300ff", fontWeight: 600 }}>customise behaviours</Link>
            {" · "}
            <Link to="/settings/achievements" style={{ color: "#b300ff", fontWeight: 600 }}>customise achievements</Link>
          </p>
        )}
        <div className="d-flex flex-column flex-md-row flex-wrap gap-2">
          <Link className="btn app-btn-secondary" to="/stars/all">All Recognition</Link>
          <Link className="btn app-btn-secondary" to="/behaviour">Behaviour Log</Link>
          <Link className="btn app-btn-secondary" to="/achievement">Achievement Log</Link>
          <Link className="btn app-btn-secondary" to="/stars/summary">Recognition Summary</Link>
        </div>
      </section>
      <section aria-labelledby="sports-recognition-heading">
        <h3 id="sports-recognition-heading" className="h4">Sports Recognition</h3>
        <div className="d-flex flex-column flex-md-row flex-wrap gap-2">
          <Link className="btn app-btn-secondary" to="/sports">Sports &amp; Activities</Link>
          {!isViewer && <Link className="btn app-btn-secondary" to="/stars/sports/feedback">Sports Feedback</Link>}
          <Link className="btn app-btn-secondary" to="/stars/sports/history">Sports History</Link>
        </div>
      </section>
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

function PeriodFilter({ period, setPeriod, start, setStart, end, setEnd }) {
  return (
    <div className="mb-3">
      <label htmlFor="recognition-period" className="form-label">Date range</label>
      <select id="recognition-period" className="form-select" value={period} onChange={event => setPeriod(event.target.value)}>
        <option value="all">All time</option>
        <option value="today">Today</option>
        <option value="last7">Last 7 days</option>
        <option value="month">This month</option>
        <option value="year">This year</option>
        <option value="custom">Custom range</option>
      </select>
      {period === "custom" && (
        <div className="d-flex flex-wrap gap-3 mt-2">
          <label>From <input type="date" className="form-control" value={start} onChange={event => setStart(event.target.value)} /></label>
          <label>To <input type="date" className="form-control" value={end} onChange={event => setEnd(event.target.value)} /></label>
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
  const [type, setType] = useState("all");
  const range = usePeriod();
  const entries = [
    ...behaviour.map(entry => ({ ...entry, type: "Behaviour", title: entry.category })),
    ...achievements.map(entry => ({ ...entry, type: "Achievement" }))
  ].filter(entry =>
    (type === "all" || entry.type === type) &&
    matchesPeriod(entry.date, range.period, range.start, range.end)
  ).sort((a, b) => (new Date(b.date).getTime() || 0) - (new Date(a.date).getTime() || 0));

  return (
    <StarsPage title="All Recognition">
      <p>Behaviour and achievement records, including stars awarded through sports feedback.</p>
      <label htmlFor="recognition-type" className="form-label">Recognition type</label>
      <select id="recognition-type" className="form-select mb-3" value={type} onChange={event => setType(event.target.value)}>
        <option value="all">All types</option>
        <option value="Behaviour">Behaviour</option>
        <option value="Achievement">Achievement</option>
      </select>
      <PeriodFilter {...range} />
      {entries.length === 0 && <p>No recognition found for this selection.</p>}
      {entries.map(entry => <ActivityCard key={`${entry.type}-${entry.id}`} activity={entry} />)}
    </StarsPage>
  );
}

export function RecognitionSummary() {
  const behaviour = useAppStore(s => s.behaviourLogs);
  const achievements = useAppStore(s => s.achievements);
  const rewards = useAppStore(s => s.rewardLogs);
  const balance = useAppStore(s => s.starBalance);
  const range = usePeriod();
  const inRange = entry => matchesPeriod(entry.date, range.period, range.start, range.end);
  const behaviourStars = behaviour.filter(inRange).reduce((sum, entry) => sum + Number(entry.stars ?? 0), 0);
  const achievementStars = achievements.filter(inRange).reduce((sum, entry) => sum + Number(entry.stars ?? 0), 0);
  const redeemed = rewards.filter(inRange).reduce((sum, entry) => sum + Number(entry.cost ?? entry.stars ?? 0), 0);

  return (
    <StarsPage title="Recognition Summary">
      <PeriodFilter {...range} />
      <div className="d-flex flex-wrap gap-3">
        {[
          ["Current balance", balance],
          ["Behaviour (net)", behaviourStars],
          ["Achievements", achievementStars],
          ["Redeemed", -redeemed],
          ["Net change for period", behaviourStars + achievementStars - redeemed]
        ].map(([label, amount]) => (
          <div className="border rounded p-3" key={label}>
            <strong>{label}</strong><div>{amount} ⭐</div>
          </div>
        ))}
      </div>
      <p className="mt-3">Sports feedback awards are included in behaviour. Current balance is the saved balance, not a reconstruction from this report.</p>
      <Link to="/">View Dashboard activity</Link>
    </StarsPage>
  );
}
