import { Link } from "react-router-dom";
import "../styles/landing.css";

export default function HeaderPublic() {
  return (
    <header className="landing-header">
      <div className="landing-header-inner">
        <Link
          className="landing-brand"
          to="/"
          aria-label="Piper Tracker home"
        >
          <span
            className="landing-brand-mark"
            aria-hidden="true"
          >
            ✦
          </span>

          <span>Piper Tracker</span>
        </Link>

        <Link
          className="landing-header-login"
          to="/login"
        >
          Log in
          <span aria-hidden="true">→</span>
        </Link>
      </div>
    </header>
  );
}
