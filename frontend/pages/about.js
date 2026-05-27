import SiteShell from "../components/SiteShell";

export default function About() {
  return (
    <SiteShell>
      <section className="page-hero">
        <span className="eyebrow">About</span>
        <h1>
          Built to help people discover funding opportunities, not provide
          grants.
        </h1>
        <p>
          The American Grant Association MVP is focused on clean discovery,
          verified listings, and monetization-ready access for grant research.
        </p>
      </section>

      <section className="detail-grid">
        <article className="detail-card">
          <h2>What we do</h2>
          <p>
            We organize grants into a searchable platform with useful filters,
            source links, and a premium path for deeper access.
          </p>
        </article>

        <article className="detail-card">
          <h2>What we do not do</h2>
          <p>
            We do not issue grants. We help users find them faster and decide
            which opportunities are worth pursuing.
          </p>
        </article>
      </section>
    </SiteShell>
  );
}
