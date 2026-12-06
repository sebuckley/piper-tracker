export default function TripDetailsSection({
  form,
  updateField,
}) {
  return (
    <div
      style={{
        marginTop: 24,
      }}
    >
      <h5>
        Trip Details
      </h5>

      <div
        style={{
          display: "grid",
          gridTemplateColumns:
            "repeat(auto-fit,minmax(320px,1fr))",
          gap: 20,
        }}
      >
        <div>
          <label>
            <input
              type="checkbox"
              checked={!!form.isCruise}
              onChange={(e) => updateField("isCruise", e.target.checked)}
            />{" "}
            This holiday is a cruise
          </label>
        </div>

        <div>
          <label>
            Destination
          </label>

          <input
            className="form-control"
            value={
              form.destination
            }
            onChange={(e) =>
              updateField(
                "destination",
                e.target.value
              )
            }
          />
        </div>

        <div>
          <label>
            Accommodation
          </label>

          <input
            className="form-control"
            value={
              form.accommodation
            }
            onChange={(e) =>
              updateField(
                "accommodation",
                e.target.value
              )
            }
          />
        </div>

        <div>
          <label>
            Start Date
          </label>

          <input
            type="date"
            className="form-control"
            value={
              form.startDate
            }
            onChange={(e) =>
              updateField(
                "startDate",
                e.target.value
              )
            }
          />
        </div>

        <div>
          <label>
            End Date
          </label>

          <input
            type="date"
            className="form-control"
            value={
              form.endDate
            }
            onChange={(e) =>
              updateField(
                "endDate",
                e.target.value
              )
            }
          />
        </div>
      </div>
    </div>
  );
}