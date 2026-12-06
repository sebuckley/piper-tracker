export default function ChildEventCard({
  child,
  onUpdate,
  onRemove,
}) {
  const update = (
    field,
    value
  ) => {
    onUpdate(
      child.id,
      field,
      value
    );
  };

  return (
    <div
      style={{
        border:
          "1px solid #e5e7eb",
        borderRadius: 12,
        padding: 16,
        marginBottom: 12,
        background: "#fafafa",
      }}
    >
      <div
        className="d-flex justify-content-between align-items-center mb-3"
      >
        <strong>
          {child.icon}{" "}
          {child.label}
        </strong>

        <button
          type="button"
          className="btn btn-sm btn-outline-danger"
          onClick={() =>
            onRemove(
              child.id
            )
          }
        >
          Remove
        </button>
      </div>

      <div className="row g-3">
        <div className="col-md-6">
          <label>
            Name
          </label>

          <input
            className="form-control"
            value={
              child.name
            }
            onChange={(
              e
            ) =>
              update(
                "name",
                e.target
                  .value
              )
            }
          />
        </div>

        <div className="col-md-3">
          <label>
            Date
          </label>

          <input
            type="date"
            className="form-control"
            value={
              child.date
            }
            onChange={(
              e
            ) =>
              update(
                "date",
                e.target
                  .value
              )
            }
          />
        </div>

        <div className="col-md-3">
          <label>
            Time
          </label>

          <input
            type="time"
            className="form-control"
            value={
              child.time
            }
            onChange={(
              e
            ) =>
              update(
                "time",
                e.target
                  .value
              )
            }
          />
        </div>

        <div className="col-12">
          <label>
            Notes
          </label>

          <textarea
            rows={2}
            className="form-control"
            value={
              child.description
            }
            onChange={(
              e
            ) =>
              update(
                "description",
                e.target
                  .value
              )
            }
          />
        </div>
      </div>
    </div>
  );
}