import { Link } from "react-router-dom";
import "../styles/landing.css";

export default function FooterPublic() {
  return (
    <footer className="landing-footer">
      <div className="landing-footer-inner">
        <div className="landing-footer-brand">
          <div className="landing-footer-title">
            ✦ Piper Tracker
          </div>

          <div className="landing-footer-tagline">
            Made for celebrating progress together.
          </div>
        </div>

        <nav className="landing-footer-links">
          <Link to="/privacy">Privacy Policy</Link>
          <Link to="/terms">Terms of Service</Link>
          <Link to="/support">Support</Link>
        </nav>
      </div>
    </footer>
  );
}