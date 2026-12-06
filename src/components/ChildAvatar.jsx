export default function ChildAvatar({ child, name = true, size = 120 }) {
  if (!child) return null;

  const fullName = `${child.firstName || ""} ${child.lastName || ""}`.trim();
  const initials = fullName
    .split(" ")
    .filter(Boolean)
    .map(n => n[0].toUpperCase())
    .join("");

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        
      }}
    >
      {/* Avatar Circle */}
      <div
        style={{
          width: `${size}px`,
          height: `${size}px`,
          borderRadius: "50%",
          backgroundColor: "#FF5CA8",
          border: "3px solid #b300ff",
          overflow: "hidden",
          display: "flex",
          alignItems: "center",
          justifyContent: "center"
        }}
      >
        <span
          style={{
            fontSize: `${size / 3}px`,
            fontWeight: "700",
            color: "white"
          }}
        >
          {initials || "?"}
        </span>
      </div>

      {/* Name + Sport */}
      {name && (
        <>
          <strong style={{ marginTop: "10px" }}>{fullName}</strong>
          <small>{child.preferredSport || ""}</small>
        </>
      )}
    </div>
  );
}
