import { useEffect, useState } from "react";
import { useAppStore } from "../../../store/useAppStore";

const EMPTY = [];

export default function ClubClosures({ sport, club }) {
  const childId = useAppStore((state) => state.activeChild);
  const familyId = useAppStore((state) => state.familyGroupId);
  const closures = useAppStore((state) => state.clubClosures || EMPTY);
  const load = useAppStore((state) => state.loadSportsCalendar);
  const save = useAppStore((state) => state.saveClubClosure);
  const remove = useAppStore((state) => state.deleteClubClosure);
  const [form, setForm] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!familyId || !childId) return;
    load().catch((err) => {
      console.error("Could not load club closures", err);
      setError("Could not load club closures.");
    });
  }, [load, familyId, childId]);

  const relevant = closures.filter((item) =>
    item.childId === childId && item.sportId === sport.id && item.clubId === club.id);
  return (
    <div className="mt-3">
      <strong>Club closures</strong>
      {relevant.map((item) => (
        <div key={item.id} className="d-flex flex-wrap gap-2 align-items-center mt-2">
          <span>{item.startDate} – {item.endDate}{item.reason ? `: ${item.reason}` : ""}</span>
          <button type="button" className="btn btn-sm app-btn-secondary" onClick={() => setForm(item)}>Edit</button>
          <button type="button" className="btn btn-sm btn-outline-danger" onClick={async () => {
            if (!window.confirm("Remove this club closure? Sessions may reappear.")) return;
            try { await remove(item.id); setError(""); }
            catch (err) { console.error("Could not remove closure", err); setError("Could not remove the closure."); }
          }}>Remove</button>
        </div>
      ))}
      {!form && <button type="button" className="btn btn-sm app-btn-secondary ms-2"
        onClick={() => setForm({ startDate: "", endDate: "", reason: "" })}>Add closure</button>}
      {form && (
        <form className="d-flex flex-wrap gap-2 align-items-end mt-2" onSubmit={async (event) => {
          event.preventDefault();
          try {
            await save({ ...form, childId, sportId: sport.id, clubId: club.id });
            setForm(null);
            setError("");
          } catch (err) {
            console.error("Could not save closure", err);
            setError("Could not save the closure. Check the date range and try again.");
          }
        }}>
          <label>From <input required type="date" className="form-control" value={form.startDate}
            onChange={(event) => setForm({ ...form, startDate: event.target.value })} /></label>
          <label>To <input required type="date" min={form.startDate} className="form-control" value={form.endDate}
            onChange={(event) => setForm({ ...form, endDate: event.target.value })} /></label>
          <label>Reason <input maxLength={500} className="form-control" value={form.reason}
            onChange={(event) => setForm({ ...form, reason: event.target.value })} /></label>
          <button type="submit" className="btn btn-sm app-btn-primary">Save</button>
          <button type="button" className="btn btn-sm app-btn-secondary" onClick={() => setForm(null)}>Cancel</button>
        </form>
      )}
      {error && <div role="alert" className="text-danger">{error}</div>}
    </div>
  );
}
