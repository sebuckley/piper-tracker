export default function TravelDetailsSection({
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
        Travel Details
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
            From
          </label>

          <input
            className="form-control"
            value={
              form.from
            }
            onChange={(e) =>
              updateField(
                "from",
                e.target.value
              )
            }
          />
        </div>

        <div>
          <label>
            To
          </label>

          <input
            className="form-control"
            value={
              form.to
            }
            onChange={(e) =>
              updateField(
                "to",
                e.target.value
              )
            }
          />
        </div>

        <div>
          <label>
            Departure Date
          </label>

          <input
            type="date"
            className="form-control"
            value={
              form.departureDate
            }
            onChange={(e) =>
              updateField(
                "departureDate",
                e.target.value
              )
            }
          />
        </div>

        <div>
          <label>
            Departure Time
          </label>

          <input
            type="time"
            className="form-control"
            value={
              form.departureTime
            }
            onChange={(e) =>
              updateField(
                "departureTime",
                e.target.value
              )
            }
          />
        </div>
      </div>
    </div>
  );
}