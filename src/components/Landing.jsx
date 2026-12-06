import { Link } from "react-router-dom";
import "../styles/landing.css";
import "../styles/landing.css";
import HeaderPublic from "./HeaderPublic";
import FooterPublic from "./FooterPublic";

const features = [
  {
    icon: "⚽",
    title: "Support activities and sports",
    description:
      "Track classes, clubs, skills, coach feedback and personal development in one place."
  },
  {
    icon: "⭐",
    title: "Motivate positive progress",
    description:
      "Reward effort, celebrate achievements and encourage positive habits every day."
  },
  {
    icon: "💷",
    title: "Build confidence with money",
    description:
      "Create pocket money accounts and help children learn to save, spend and manage money."
  }
];

const tools = [
  {
    icon: "💚",
    title: "Track positive behaviour",
    description:
      "Recognise effort, kindness, responsibility and positive habits as they happen."
  },
  {
    icon: "🏆",
    title: "Celebrate achievements",
    description:
      "Capture milestones, certificates, awards and proud moments worth remembering."
  },
  {
    icon: "⭐",
    title: "Create meaningful rewards",
    description:
      "Link progress and achievements to rewards that genuinely motivate your child."
  },
  {
    icon: "💷",
    title: "Manage pocket money",
    description:
      "Teach saving and spending through child-friendly bank accounts and balances."
  },
  {
    icon: "⚽",
    title: "Track clubs and activities",
    description:
      "Keep sports, gymnastics, swimming, dance and other activities organised in one place."
  },
  {
    icon: "📈",
    title: "Monitor skills and development",
    description:
      "Track skills, practice routines and progress over time with support from coaches and instructors."
  }
];

export default function Landing() {
  return (
    <div className="landing">
      <HeaderPublic />
      <main>
        <section className="landing-hero">
          <div className="landing-hero-content">
            <p className="landing-eyebrow"><span aria-hidden="true">✦</span> MADE FOR FAMILY MOMENTS</p>
            <h1>Little steps.<br /><span>Big celebrations.</span></h1>
            <p className="landing-intro">A happier way to track progress, cheer on achievements and make everyday moments count.</p>
            <Link className="landing-primary" to="/login">Log in to your tracker <span aria-hidden="true">→</span></Link>
            <p className="landing-note">Currently available to invited families.</p>
          </div>
          <div className="landing-illustration" aria-hidden="true">
            <div className="landing-orbit landing-orbit-one" />
            <div className="landing-orbit landing-orbit-two" />
            <div className="landing-preview">
              <div className="landing-preview-top"><span>YOUR FAMILY TRACKER</span><span>✦</span></div>
              <div className="landing-preview-title">Every win counts</div>
              <div className="landing-preview-subtitle">A little progress, every day.</div>
              <div className="landing-preview-stars"><span>★</span><span>★</span><span>★</span><span>★</span><span>★</span></div>
              <div className="landing-preview-card"><span className="landing-preview-icon">✓</span><span><strong>Routines</strong><small>One step at a time</small></span><b>↗</b></div>
              <div className="landing-preview-card"><span className="landing-preview-icon pink">✦</span><span><strong>Achievements</strong><small>Made for celebrating</small></span><b>↗</b></div>
              <div className="landing-preview-card"><span className="landing-preview-icon yellow">★</span><span><strong>Rewards</strong><small>Something to look forward to</small></span><b>↗</b></div>
            </div>
            <span className="landing-sparkle sparkle-one">✦</span>
            <span className="landing-sparkle sparkle-two">★</span>
          </div>
        </section>

        <section className="landing-features" aria-labelledby="features-title">
          <p className="landing-eyebrow">A LITTLE MORE JOY, EVERY DAY</p>
          <h2 id="features-title">All the moments that matter</h2>
          <p className="landing-features-intro">
  Track routines, achievements, rewards, behaviour, sports classes and skill development in one secure family dashboard designed to make progress visible and motivating.
</p>
          <div className="landing-feature-grid">
            {features.map(feature => (
              <article className="landing-feature" key={feature.title}>
                <span className="landing-feature-icon" aria-hidden="true">{feature.icon}</span>
                <h3>{feature.title}</h3>
                <p>{feature.description}</p>
              </article>
            ))}
          </div>
        </section>
<section className="landing-features" aria-labelledby="tools-title">
  <p className="landing-eyebrow">WHAT YOU CAN DO</p>

<h2 id="tools-title">
  Support every part of your child's development
</h2>

<p className="landing-features-intro">
  From activities and skills development to achievements, rewards,
  positive behaviour and pocket money management, Piper Tracker helps
  families encourage growth and celebrate progress.
</p>

  <div className="landing-feature-grid">
    {tools.map(tool => (
      <article className="landing-feature" key={tool.title}>
        <span className="landing-feature-icon" aria-hidden="true">
          {tool.icon}
        </span>

        <h3>{tool.title}</h3>

        <p>
          {tool.description}
        </p>
      </article>
    ))}
  </div>
</section>
      </main>
    <FooterPublic />
    </div>
  );
}
