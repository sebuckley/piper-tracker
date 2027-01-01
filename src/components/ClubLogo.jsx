import useProfileImage from "../hooks/useProfileImage";

export default function ClubLogo({ reference = "", icon = "", name = "Club", size = 54 }) {
  const imageUrl = useProfileImage(reference);
  return (
    <div
      aria-hidden="true"
      style={{
        width: size,
        height: size,
        minWidth: size,
        borderRadius: Math.max(12, Math.round(size * 0.28)),
        background: "#ffffff",
        border: "1px solid #ead5f5",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        fontSize: Math.round(size * 0.5),
        overflow: "hidden",
      }}
    >
      {icon ? (
        <span>{icon}</span>
      ) : imageUrl ? (
        <img
          src={imageUrl}
          alt={`${name} logo`}
          style={{ width: "100%", height: "100%", objectFit: "cover" }}
        />
      ) : (
        <span>🏟️</span>
      )}
    </div>
  );
}
