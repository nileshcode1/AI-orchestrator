import Link from "next/link";
import SiteShell from "../components/SiteShell";

const resources = [
  {
    title: "Grants for nonprofits",
    text: "Guides for nonprofit teams that need reliable funding opportunities.",
  },
  {
    title: "Small business grants USA",
    text: "A practical roundup for founders and small businesses searching for support.",
  },
  {
    title: "How to apply for grants",
    text: "A simple application checklist to help users move from discovery to submission.",
  },
];

export default function Resources() {
  return (
    <SiteShell>
      <section className="page-hero">
        <span className="eyebrow">Resources</span>
        <h1>Helpful references for grant discovery and research.</h1>
        <p>
          Use these guides and notes to keep the platform practical for users
          and efficient for the admin team.
        </p>
      </section>

      <section className="grant-grid">
        {resources.map((item) => (
          <article key={item.title} className="grant-card">
            <h3>{item.title}</h3>
            <p>{item.text}</p>
          </article>
        ))}
      </section>

      <section className="section-block">
        <div className="detail-card">
          <span className="eyebrow">Email system</span>
          <h2>Weekly grant alerts and deadline reminders</h2>
          <p>
            Capture emails on the platform and use them later for weekly alerts,
            deadline reminders, and new grant updates.
          </p>
        </div>
      </section>

      <section className="section-block">
        <Link href="/find" className="btn btn--primary">
          Browse grants
        </Link>
      </section>
    </SiteShell>
  );
}
