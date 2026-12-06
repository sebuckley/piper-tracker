import HeaderPublic from "./HeaderPublic";
import FooterPublic from "./FooterPublic";

export default function PrivacyPolicy() {
  return (
    <div className="landing">
      <HeaderPublic />

      <main className="policy-page">
        <div className="policy-hero">
          <p className="policy-eyebrow">
            PRIVACY POLICY
          </p>

          <h1 className="policy-title">
            Keeping Family Information Safe
          </h1>

          <p className="policy-description">
            Piper Tracker is built to help families celebrate progress
            together. Protecting your information and your children's
            information is an important part of that responsibility.
          </p>

          <p className="policy-updated">
            Last updated: 9 November 2026
          </p>
        </div>

        <div className="policy-grid">

          <section className="policy-card">
            <h2>Introduction</h2>

            <p>
              Piper Tracker helps families track routines,
              achievements, rewards, behaviour and sports
              development in a secure online environment.
            </p>

            <p>
              This Privacy Policy explains what information is
              collected, how that information is used and the
              choices available to you.
            </p>
          </section>

          <section className="policy-card">
            <h2>Information We Collect</h2>

            <ul>
              <li>Account information such as name and email address.</li>
              <li>Family and child profiles created by authorised users.</li>
              <li>Achievements, rewards and progress records.</li>
              <li>Sports activities, skills and development records.</li>
              <li>Technical information required to operate the service.</li>
            </ul>
          </section>

          <section className="policy-card">
            <h2>How Information Is Used</h2>

            <ul>
              <li>Provide and maintain Piper Tracker.</li>
              <li>Synchronise family information between devices.</li>
              <li>Display achievements, rewards and activity history.</li>
              <li>Improve reliability, security and performance.</li>
              <li>Respond to support requests and account enquiries.</li>
            </ul>
          </section>

          <section className="policy-card">
            <h2>Children's Information</h2>

            <p>
              Piper Tracker is designed to be used by parents,
              guardians and authorised family members.
            </p>

            <p>
              Child profiles and activity records are managed
              by responsible adults using the platform.
            </p>
          </section>

          <section className="policy-card">
            <h2>Data Security</h2>

            <p>
              We take reasonable measures to protect information
              from unauthorised access, disclosure, alteration
              or destruction.
            </p>

            <p>
              While no online service can guarantee absolute
              security, safeguarding family information remains
              a priority.
            </p>
          </section>

          <section className="policy-card">
            <h2>Information Sharing</h2>

            <p>
              Piper Tracker does not sell personal information.
            </p>

            <p>
              Information is shared only when necessary to
              operate the service, comply with legal obligations
              or protect platform security.
            </p>
          </section>

          <section className="policy-card">
            <h2>Your Choices</h2>

            <p>
              You may request updates, corrections or deletion
              of information associated with your account where
              applicable.
            </p>
          </section>

          <section className="policy-card">
            <h2>Policy Changes</h2>

            <p>
              This Privacy Policy may be updated from time to
              time. Significant changes will be reflected on
              this page.
            </p>
          </section>

          <section className="policy-card policy-card-full policy-contact">
            <h2>Contact</h2>

            <p>
              If you have any questions about this Privacy Policy
              or how your information is handled, please contact
              the Piper Tracker team.
            </p>
          </section>

        </div>
      </main>

      <FooterPublic />
    </div>
  );
}