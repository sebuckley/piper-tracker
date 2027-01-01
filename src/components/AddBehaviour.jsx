import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useAppStore } from "../store/useAppStore";
import BehaviourLog from "./BehaviourLog";
import { BEHAVIOUR_HELP, CHILD_VIEW_EXPLANATION } from "../utils/uxCopy";
import StarRatingInput from "./reusable/starInput";

export default function AddBehaviour() {
  const [searchParams] = useSearchParams();
  const addBehaviourLog = useAppStore(s => s.addBehaviourLog);
  const behaviourLogs = useAppStore(s => s.behaviourLogs);
  const behaviourTemplates = useAppStore(s => s.behaviourTemplates);
  const starBalance = useAppStore(s => s.starBalance);
  const setState = useAppStore(s => s.setState);

  const isViewer = useAppStore(s => s.isViewer());

  const [category, setCategory] = useState("");
  const [stars, setStars] = useState(1);
  const [description, setDescription] = useState("");
  const [showAddForm, setShowAddForm] = useState(() => searchParams.get("add") === "1");

  const detectType = (t) => {
    if (t.type) return t.type;
    return t.stars < 0 ? "negative" : "positive";
  };

  const positiveTemplates = behaviourTemplates.filter(
    t => detectType(t) === "positive"
  );

  const negativeTemplates = behaviourTemplates.filter(
    t => detectType(t) === "negative"
  );

  const isNegative = stars < 0;

  const previewStars = isNegative
    ? Number(starBalance) - Math.abs(Number(stars))
    : Number(starBalance) + Number(stars);

  const undoLastBehaviour = () => {
    if (isViewer) return;
    if (behaviourLogs.length === 0) return;

    const last = behaviourLogs[0];
    const restoredBalance = Number(starBalance) - Number(last.stars);

    setState({
      behaviourLogs: behaviourLogs.slice(1),
      starBalance: restoredBalance
    });
  };

  return (
    <div className="container" style={{ maxWidth: "1200px" }}>

      <nav aria-label="Breadcrumb" className="mb-3" style={{ fontSize: "18px", fontWeight: 600, textAlign: "left" }}>
        <Link to="/stars"     
        style={{
        color: "#b300ff",
        fontWeight: 600,
        textDecoration: "none"
        }}>Stars</Link>   
        <span style={{ color: "#1f2a44", margin: "0 8px" }}>/</span> 
        <span style={{ color: "#1f2a44" }}>Behaviour log</span>
      </nav>      

      {/* Page Title */}
      <h2
        className="h3 mt-3 mb-4"
        style={{
          color: "#b300ff",
          fontWeight: 700,
          letterSpacing: "0.5px",
          textAlign: "center"
        }}
      >
        Behaviour
      </h2>
      <p className="text-center mb-4" style={{ color: "#555" }}>
        {BEHAVIOUR_HELP.description} Examples: {BEHAVIOUR_HELP.examples}
        {!isViewer && (
          <>
            <br />
            You can customise this list to suit your family.{" "}
            <Link to="/settings/behaviour" style={{ color: "#b300ff", fontWeight: 600 }}>Customise behaviours →</Link>
          </>
        )}
      </p>

      {/* Add Button */}
      {!isViewer && (
        <div className="d-flex justify-content-end align-items-center mb-3">
          <button
            className="btn"
            style={{
              background: "#b300ff",
              color: "white",
              borderRadius: "10px",
              padding: "6px 14px",
              fontWeight: 600
            }}
            onClick={() => setShowAddForm(!showAddForm)}
          >
            {showAddForm ? "Hide" : "Add Behaviour"}
          </button>
        </div>
      )}

      {/* Viewer Mode Banner */}
      {isViewer && (
        <div
          style={{
            background: "#e8f4ff",
            borderRadius: "12px",
            padding: "12px",
            textAlign: "center",
            color: "#1f2a44",
            fontWeight: 600,
            marginBottom: "20px"
          }}
        >
          Child View: behaviour logs cannot be added on this device. {CHILD_VIEW_EXPLANATION}
        </div>
      )}

      {/* Add Form */}
      {!isViewer && showAddForm && (
        <div
          className="mb-4"
          style={{
            background: "white",
            border: "1px solid #e6e6e6",
            borderRadius: "16px",
            padding: "16px",
            textAlign: "left"
          }}
        >
          {/* Section Header */}
          <h3
            className="h4 mb-3"
            style={{ color: "#1f2a44", fontWeight: 600 }}
          >
            {isNegative ? "Remove Stars" : "Award Stars"}
          </h3>

{/* POSITIVE BEHAVIOUR */}
<h4
  className="h5 mb-3"
  style={{
    color: "#1f2a44",
    fontWeight: 600,
  }}
>
  Positive Behaviour
</h4>

<div className="d-flex flex-wrap gap-2 mb-4">
  {positiveTemplates.map((t) => {
    const isSelected =
      category === t.category &&
      stars === Math.abs(t.stars);

    return (
      <button
        key={t.id}
        type="button"
        aria-pressed={isSelected}
        className="btn d-inline-flex align-items-center gap-2"
        onClick={() => {
          setCategory(t.category);
          setDescription(t.desc);
          setStars(Math.abs(t.stars));
        }}
        style={{
          backgroundColor: isSelected ? "#d1fae5" : "#f0fdf4",
          color: "#166534",
          border: isSelected
            ? "2px solid #16a34a"
            : "1px solid #bbf7d0",
          borderRadius: "12px",
padding: "14px 12px",
minHeight: "52px",
fontWeight: 600,
fontSize: "14px",
lineHeight: "1.4",
          textAlign: "left",
          transition: "all 0.15s ease",
        }}
      >
        <span>{t.category}</span>

        <span
          className="d-inline-flex align-items-center gap-1"
          style={{
            backgroundColor: "#dcfce7",
            color: "#166534",
            borderRadius: "8px",
padding: "5px 8px",
fontSize: "20px",
            fontWeight: 700,
            whiteSpace: "nowrap",
          }}
        >
          ⭐ +{Math.abs(t.stars)}
        </span>
      </button>
    );
  })}
</div>

{/* NEGATIVE BEHAVIOUR */}
<h4
  className="h5 mb-3"
  style={{
    color: "#1f2a44",
    fontWeight: 600,
  }}
>
  Negative Behaviour
</h4>

<div className="d-flex flex-wrap gap-2 mb-4">
  {negativeTemplates.map((t) => {
    const isSelected =
      category === t.category &&
      stars === -Math.abs(t.stars);

    return (
      <button
        key={t.id}
        type="button"
        aria-pressed={isSelected}
        className="btn d-inline-flex align-items-center gap-2"
        onClick={() => {
          setCategory(t.category);
          setDescription(t.desc);
          setStars(-Math.abs(t.stars));
        }}
        style={{
          backgroundColor: isSelected ? "#ffe4e6" : "#fff1f2",
          color: "#9f1239",
          border: isSelected
            ? "2px solid #e11d48"
            : "1px solid #fecdd3",
          borderRadius: "12px",
padding: "14px 12px",
minHeight: "52px",
fontWeight: 600,
fontSize: "14px",
lineHeight: "1.4",
          textAlign: "left",
          transition: "all 0.15s ease",
        }}
      >
        <span>{t.category}</span>

        <span
          className="d-inline-flex align-items-center gap-1"
          style={{
            backgroundColor: "#ffe4e6",
            color: "#9f1239",
            borderRadius: "8px",
padding: "5px 8px",
fontSize: "20px",
            fontWeight: 700,
            whiteSpace: "nowrap",
          }}
        >
          ⭐ {-Math.abs(t.stars)}
        </span>
      </button>
    );
  })}
</div>

          {/* Reason */}
          <label className="form-label" style={{ color: "#1f2a44" }}>
            Reason
          </label>
          <input
            className="form-control mb-3"
            placeholder="Enter behaviour reason..."
            value={category}
            onChange={e => setCategory(e.target.value)}
            style={{ borderRadius: "12px" }}
          />

          {/* Stars */}
          <label className="form-label" style={{ color: "#1f2a44" }}>
            Stars {isNegative ? "Removed" : "Awarded"}
          </label>
          <StarRatingInput
            value={stars}
            onChange={setStars}
            label="Behaviour Stars"
            type="behaviour"
          />
          {/* Preview */}
          <div
            className="mb-3 p-3"
            style={{
              background: "#f8f8ff",
              borderRadius: "12px",
              border: "1px solid #e6e6e6"
            }}
          >
            <strong>Current Stars:</strong> ⭐{starBalance}
            <br />
            <strong>After This Behaviour:</strong> ⭐{previewStars}
          </div>

          {/* Description */}
          <label className="form-label" style={{ color: "#1f2a44" }}>
            Notes (optional)
          </label>
          <textarea
            className="form-control mb-4"
            placeholder={
              isNegative
                ? "Describe what happened..."
                : "Describe what Piper did..."
            }
            value={description}
            onChange={e => setDescription(e.target.value)}
            style={{
              borderRadius: "12px",
              minHeight: "120px"
            }}
          />

          {/* Buttons */}
          <div className="d-flex justify-content-end gap-2">

            <button
              className="btn"
              style={{
                background: "#b300ff",
                color: "white",
                borderRadius: "10px",
                padding: "6px 14px",
                fontWeight: 600
              }}
              onClick={() => {
                if (!category.trim()) return;

                addBehaviourLog(
                  category,
                  description,
                  stars,
                  new Date()
                );

                setCategory("");
                setDescription("");
                setStars(1);
                setShowAddForm(false);
              }}
            >
              Save
            </button>

            <button
              className="btn"
              style={{
                background: "white",
                border: "1px solid #ccc",
                borderRadius: "10px",
                padding: "6px 14px",
                fontWeight: 600
              }}
              onClick={() => setShowAddForm(false)}
            >
              Cancel
            </button>

            <button
              className="btn"
              style={{
                background: "red",
                color: "white",
                borderRadius: "10px",
                padding: "6px 14px",
                fontWeight: 600
              }}
              onClick={undoLastBehaviour}
            >
              Undo
            </button>

          </div>
        </div>
      )}

      {/* Behaviour Log */}
      <BehaviourLog />
    </div>
  );
}
