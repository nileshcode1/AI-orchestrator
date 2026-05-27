import { useState } from "react";
import SiteShell from "../components/SiteShell";
import { API_URL } from "../lib/api";

export default function LeadMagnet() {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState("");
  const [grants, setGrants] = useState([]);

  async function handleSubmit(e) {
    e.preventDefault();
    const grantsResponse = await fetch(`${API_URL}/grants`);
    const grantData = await grantsResponse.json();

    await fetch(`${API_URL}/leads`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email }),
    });
    setGrants((grantData || []).slice(0, 5));
    setStatus("Thanks. Your free grant list request has been captured.");
  }

  return (
    <SiteShell>
      <section className="page-hero">
        <span className="eyebrow">Lead Magnet</span>
        <h1>Top 50 Grants Available This Month</h1>
        <p>
          Enter your email to receive the list and stay in the loop for new
          opportunities.
        </p>
      </section>

      <section className="detail-grid">
        <article className="detail-card">
          <h2>Get the list</h2>
          <form onSubmit={handleSubmit} className="search-bar">
            <input
              type="email"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
            <button className="btn btn--primary" type="submit">
              Send me the list
            </button>
          </form>
          {status ? <p>{status}</p> : null}
        </article>

        <article className="detail-card">
          <h2>What they receive</h2>
          <ul className="detail-list">
            <li>Curated grant opportunities</li>
            <li>Official source links</li>
            <li>Deadline reminders</li>
          </ul>
        </article>
      </section>

      {grants.length ? (
        <section className="section-block">
          <div className="detail-card">
            <h2>Top grants preview</h2>
            <div className="results-list">
              {grants.map((grant) => (
                <article className="result-card" key={grant.id}>
                  <strong>{grant.grant_name}</strong>
                  <p>
                    {grant.currency || "USD"}{" "}
                    {grant.funding_amount_fixed ||
                      grant.funding_amount_max ||
                      grant.funding_amount_min ||
                      "Varying"}
                  </p>
                </article>
              ))}
            </div>
          </div>
        </section>
      ) : null}
    </SiteShell>
  );
}
