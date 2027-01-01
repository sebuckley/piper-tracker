import { KNOWN_AS_MAX_LENGTH, RELATIONSHIP_OPTIONS, knownAsPlaceholder } from "../utils/relationships";

const labelStyle = { color: "#1f2a44", fontWeight: 600 };

export default function RelationshipFields({
  idPrefix, value, onChange, disabled = false,
  roleLabel = "Your relationship to this child",
  knownAsLabel = "What does this child call you?"
}) {
  const role = value?.role || "";
  const knownAs = value?.knownAs || "";
  return (
    <>
      <div className="mb-3">
        <label htmlFor={`${idPrefix}-role`} className="form-label" style={labelStyle}>{roleLabel}</label>
        <select
          id={`${idPrefix}-role`}
          className="form-select"
          style={{ borderRadius: "12px" }}
          value={role}
          disabled={disabled}
          onChange={event => onChange({ role: event.target.value, knownAs })}
        >
          <option value="">Select relationship</option>
          {RELATIONSHIP_OPTIONS.map(option => <option key={option} value={option}>{option}</option>)}
        </select>
      </div>
      <div className="mb-3">
        <label htmlFor={`${idPrefix}-known-as`} className="form-label" style={labelStyle}>{knownAsLabel}</label>
        <input
          id={`${idPrefix}-known-as`}
          type="text"
          className="form-control"
          style={{ borderRadius: "12px" }}
          maxLength={KNOWN_AS_MAX_LENGTH}
          placeholder={knownAsPlaceholder(role)}
          value={knownAs}
          disabled={disabled}
          onChange={event => onChange({ role, knownAs: event.target.value })}
        />
        <div className="form-text">Shown in activity instead of your account name, e.g. "Daddy awarded 2 stars".</div>
      </div>
    </>
  );
}
