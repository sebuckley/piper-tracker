import HeaderPublic from "./HeaderPublic";
import FooterPublic from "./FooterPublic";
import "../styles/policy.css";

export default function TermsOfService() {
  return (
    <div className="terms-of-service landing">
      <HeaderPublic />

      <main className="policy-page">
        <div className="policy-hero">
          <p className="policy-eyebrow">TERMS OF SERVICE</p>

          <h1 className="policy-title">
            Terms of Service
          </h1>

          <p className="policy-description">
            These terms explain how Piper Tracker can be used and the
            responsibilities of everyone using the service.
          </p>

          <p className="policy-updated">
            Last updated: 9 November 2026
          </p>
        </div>

        <div className="policy-grid">

          <section className="policy-card">
            <h2>Acceptance of Terms</h2>

            <p>
              By accessing or using Piper Tracker, you agree to be
              bound by these Terms of Service.
            </p>

            <p>
              If you do not agree with these terms, you should not
              use the service.
            </p>
          </section>

          <section className="policy-card">
            <h2>Purpose of Piper Tracker</h2>

            <p>
              Piper Tracker is a family-focused platform designed to
              help parents, guardians and authorised family members
              track routines, achievements, rewards, behaviour and
              sports development.
            </p>

            <p>
              The service is intended to encourage positive progress
              and support family organisation.
            </p>
          </section>

          <section className="policy-card">
            <h2>Accounts and Security</h2>

            <ul>
              <li>You are responsible for maintaining the security of your account.</li>
              <li>You must keep your login credentials confidential.</li>
              <li>You are responsible for activities that occur under your account.</li>
              <li>You should notify us if you believe unauthorised access has occurred.</li>
            </ul>
          </section>

          <section className="policy-card">
            <h2>Family Information</h2>

            <p>
              Information entered into Piper Tracker should be accurate
              and managed responsibly.
            </p>

            <p>
              You should only create child profiles and upload
              information that you are authorised to manage.
            </p>
          </section>

          <section className="policy-card">
            <h2>Acceptable Use</h2>

            <ul>
              <li>Do not attempt to access accounts that do not belong to you.</li>
              <li>Do not interfere with the security or operation of the service.</li>
              <li>Do not upload unlawful, abusive or harmful content.</li>
              <li>Do not use Piper Tracker to distribute spam or malicious software.</li>
            </ul>
          </section>

          <section className="policy-card">
            <h2>Availability of the Service</h2>

            <p>
              We aim to keep Piper Tracker available and reliable at
              all times.
            </p>

            <p>
              However, maintenance, upgrades or unforeseen technical
              issues may occasionally affect service availability.
            </p>
          </section>

          <section className="policy-card">
            <h2>Intellectual Property</h2>

            <p>
              The Piper Tracker application, branding, software,
              content and design remain the property of Piper Tracker.
            </p>

            <p>
              Your family information and data remain yours.
            </p>
          </section>

          <section className="policy-card">
            <h2>Suspension and Termination</h2>

            <p>
              We may suspend or terminate access to Piper Tracker where
              necessary to protect users, maintain platform security,
              investigate misuse or comply with legal obligations.
            </p>
          </section>

          <section className="policy-card">
            <h2>Limitation of Liability</h2>

            <p>
              Piper Tracker is provided on an "as available" basis.
            </p>

            <p>
              While we take reasonable steps to maintain the quality
              and availability of the service, we cannot guarantee
              uninterrupted operation or freedom from all defects.
            </p>
          </section>

          <section className="policy-card">
            <h2>Privacy</h2>

            <p>
              Use of Piper Tracker is also governed by our Privacy Policy,
              which explains how information is collected, stored and used.
            </p>
          </section>

          <section className="policy-card policy-card-full">
            <h2>Changes to These Terms</h2>

            <p>
              These Terms of Service may be updated from time to time.
              Continued use of Piper Tracker after changes become effective
              constitutes acceptance of the revised terms.
            </p>
          </section>

          <section className="policy-card policy-card-full policy-contact">
            <h2>Contact</h2>

            <p>
              If you have any questions about these Terms of Service,
              please contact the Piper Tracker team.
            </p>
          </section>

        </div>
      </main>

      <FooterPublic />
    </div>
  );
}