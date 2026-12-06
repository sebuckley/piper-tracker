export default function FlightFields({ flight, updateField, minDate, maxDate }) {
  const dateTimeFields = [
    ["departure", "Departure"],
    ["arrival", "Arrival"],
  ];
  return (
    <div className="row g-3">
      <p className="col-12 mb-0">Departure date is required. Other flight details are optional.</p>
      {[
        ["airline", "Airline", "text"],
        ["flightNumber", "Flight number", "text"],
        ["departureAirport", "Departure airport", "text"],
        ["arrivalAirport", "Arrival airport", "text"],
      ].map(([field, label, type]) => (
        <div className="col-md-6" key={field}>
          <label>
            {label}
            <input
              className="form-control"
              type={type}
              value={flight[field] || ""}
              onChange={(e) => updateField(field, e.target.value)}
            />
          </label>
        </div>
      ))}
      {dateTimeFields.map(([prefix, label]) => {
        const dateTime = flight[`${prefix}DateTime`] || "";
        const date = flight[`flight${label}Date`] ?? (dateTime.slice(0, 10) || flight.date || "");
        const time = flight[`flight${label}Time`] ?? (dateTime.slice(11, 16) || (prefix === "departure" && flight.id ? flight.time : "") || "");
        const change = (nextDate, nextTime) => {
          updateField(`flight${label}Date`, nextDate);
          updateField(`flight${label}Time`, nextTime);
          updateField(`${prefix}DateTime`, nextDate && nextTime ? `${nextDate}T${nextTime}` : "");
        };
        return (
          <div className="col-md-6" key={prefix}>
            <label>{label} date
              <input className="form-control" type="date" value={date} min={minDate} max={maxDate}
                onChange={(e) => change(e.target.value, time)} />
            </label>
            <label>{label} time
              <input className="form-control" type="time" value={time}
                onChange={(e) => change(date, e.target.value)} />
            </label>
          </div>
        );
      })}
    </div>
  );
}
