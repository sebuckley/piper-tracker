import HeaderPublic from "./HeaderPublic";
import FooterPublic from "./FooterPublic";
import "../styles/policy.css";

export default function Support() {
  return (
    <div className="support-page landing">
      <HeaderPublic />

      <main className="policy-page">
        <div className="policy-hero">
          <p className="policy-eyebrow">SUPPORT</p>

          <h1 className="policy-title">
            How Can We Help?
          </h1>

          <p className="policy-description">
            Find answers to common questions about Piper Tracker or get
            in touch if you need additional support.
          </p>
        </div>

        <div className="policy-grid">

          <section className="policy-card">
            <h2>Getting Started</h2>

            <p>
              Piper Tracker helps families track routines, achievements,
              rewards, behaviour and sports development in one place.
            </p>

            <p>
              If you have been invited to join a family account, use the
              login page and sign in using your registered email address.
            </p>
          </section>

          <section className="policy-card">
            <h2>Account Access</h2>

            <p>
              If you are unable to access your account, first confirm that
              you are using the correct email address.
            </p>

            <p>
              If problems continue, contact support and include as much
              information as possible about the issue.
            </p>
          </section>

          <section className="policy-card">
            <h2>Managing Family Members</h2>

            <p>
              Parents and authorised family members can manage child
              profiles, routines, achievements, rewards and activities
              within the app.
            </p>

            <p>
              Access levels may differ depending on how your family setup
              has been configured.
            </p>
          </section>

          <section className="policy-card">
            <h2>Reporting Issues</h2>

            <p>
              If something is not working as expected, please provide:
            </p>

            <ul>
              <li>The page where the problem occurred.</li>
              <li>What you expected to happen.</li>
              <li>What actually happened.</li>
              <li>Any error messages you received.</li>
              <li>The device and browser you were using.</li>
            </ul>
          </section>

          <section className="policy-card">
            <h2>Privacy & Security</h2>

            <p>
              Protecting family information is important to us.
            </p>

            <p>
              Please review our Privacy Policy for information about how
              data is stored, processed and protected.
            </p>
          </section>

          <section className="policy-card">
            <h2>Feature Requests</h2>

            <p>
              We are always looking for ways to improve Piper Tracker.
            </p>

            <p>
              Suggestions for new routines, reward systems, sports
              tracking features and family tools are welcome.
            </p>
          </section>

          <section className="policy-card policy-card-full policy-contact">
            <h2>Contact Support</h2>

            <p>
              Need help?
            </p>

            <p>
              Email: support@pipertracker.com
            </p>

            <p>
              We aim to respond as quickly as possible and appreciate your
              patience while we investigate any issues.
            </p>
          </section>

        </div>
      </main>

      <FooterPublic />
    </div>
  );
}