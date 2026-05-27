import SiteShell from "../components/SiteShell";
import { fetchJSON } from "../lib/api";

function sortByDeadline(grants) {
  return [...grants]
    .filter((grant) => grant.application_deadline)
    .sort(
      (a, b) =>
        new Date(a.application_deadline) - new Date(b.application_deadline),
    );
}

export default function Calendar({ grants }) {
  const upcoming = sortByDeadline(grants).slice(0, 10);

  return (
    <SiteShell>
      <section className="page-hero">
        <span className="eyebrow">Grant Calendar</span>
        <h1>Upcoming application deadlines.</h1>
        <p>
          Keep track of the nearest grant deadlines so users can act before the
          window closes.
        </p>
      </section>

      <section className="detail-card">
        <div className="results-list">
          {upcoming.map((grant) => (
            <article className="result-card" key={grant.id}>
              <strong>{grant.grant_name}</strong>
              <p>{grant.application_deadline}</p>
            </article>
          ))}
        </div>
      </section>
    </SiteShell>
  );
}

export async function getServerSideProps() {
  const grants = await fetchJSON("/grants");
  return { props: { grants: grants || [] } };
}
