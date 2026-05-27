import { useRouter } from "next/router";
import { useEffect, useState } from "react";
import Link from "next/link";
import { FiExternalLink, FiLock } from "react-icons/fi";
import SiteShell from "../../components/SiteShell";
import GrantDetailsSkeleton from "../../components/GrantDetailsSkeleton";
import { API_URL } from "../../lib/api";

export default function GrantPage() {
  const router = useRouter();
  const { id } = router.query;
  const [grant, setGrant] = useState(null);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [hasAccess, setHasAccess] = useState(false);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const token = window.localStorage.getItem("aga_token");
      setHasAccess(!!token);
      if (!token) {
        router.push("/login-signup?mode=login");
      }
    }
  }, [router]);

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    setLoadError("");
    fetch(`${API_URL}/grants/${id}`)
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((data) => setGrant(data))
      .catch(() => {
        setGrant(null);
        setLoadError("Unable to load this grant right now.");
      })
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return (
      <SiteShell>
        <GrantDetailsSkeleton />
      </SiteShell>
    );
  }

  if (!grant) {
    return (
      <SiteShell>
        <section className="page-hero">
          <div className="detail-card">
            {loadError || "Grant details not found."}
          </div>
        </section>
      </SiteShell>
    );
  }

  const eligibility = Array.isArray(grant.eligibility_criteria)
    ? grant.eligibility_criteria
    : [];

  return (
    <SiteShell>
      <section className="detail-hero">
        <span className="eyebrow">Grant details</span>
        <h1>{grant.grant_name}</h1>
        <p>{grant.description_short || grant.description_detailed}</p>

        <div className="detail-meta">
          <span>{grant.grant_id}</span>
          <span>{grant.category}</span>
          <span style={{ textTransform: "capitalize" }}>
            {grant.subcategory || "General"}
          </span>
          <span>
            {grant.location_global
              ? "Global"
              : grant.location_country || "Worldwide"}
          </span>
        </div>
      </section>

      <section className="detail-grid" style={{ marginTop: 18 }}>
        <article className="detail-card" style={{ position: "relative" }}>
          <h2>Overview</h2>
          <p style={{ color: "var(--muted)", lineHeight: 1.8 }}>
            {grant.description_detailed ||
              grant.description_short ||
              "No description available."}
          </p>

          <div className="detail-list">
            <div>
              <strong>Funding Range</strong>
              <p>
                {grant.funding_amount_min
                  ? `$${Number(grant.funding_amount_min).toLocaleString()}`
                  : "-"}{" "}
                to{" "}
                {grant.funding_amount_max
                  ? `$${Number(grant.funding_amount_max).toLocaleString()}`
                  : "-"}{" "}
                {grant.currency}
              </p>
            </div>
            <div>
              <strong>Fixed value</strong>
              <p>
                {grant.funding_amount_fixed
                  ? `$${Number(grant.funding_amount_fixed).toLocaleString()}`
                  : "-"}{" "}
                {grant.currency}
              </p>
            </div>
            <div>
              <strong>Application window</strong>
              <p>
                {grant.application_start_date
                  ? new Date(grant.application_start_date).toLocaleDateString()
                  : "-"}{" "}
                to{" "}
                {grant.application_deadline
                  ? new Date(grant.application_deadline).toLocaleDateString()
                  : "Rolling"}
              </p>
            </div>
          </div>
        </article>

        <article
          className="detail-card"
          style={{ position: "relative", overflow: "hidden" }}
        >
          <h2>Eligibility & Application</h2>

          <div
            style={{
              filter: hasAccess ? "none" : "blur(4px)",
              pointerEvents: hasAccess ? "auto" : "none",
              userSelect: hasAccess ? "auto" : "none",
            }}
          >
            <ul className="detail-list">
              {eligibility.length ? (
                eligibility.map((item, index) => <li key={index}>{item}</li>)
              ) : (
                <li>
                  No eligibility criteria listed. Ensure you review the official
                  grant documentation carefully.
                </li>
              )}
            </ul>

            <div style={{ marginTop: 18 }}>
              <a
                className="btn btn--primary"
                href={grant.source_link}
                target="_blank"
                rel="noreferrer"
              >
                Apply on official site{" "}
                <FiExternalLink style={{ marginLeft: 6 }} />
              </a>
            </div>
          </div>

          {!hasAccess && (
            <div
              style={{
                position: "absolute",
                top: 0,
                left: 0,
                right: 0,
                bottom: 0,
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                background: "rgba(255, 255, 255, 0.4)",
                zIndex: 10,
                textAlign: "center",
                padding: 20,
              }}
            >
              <FiLock
                size={32}
                style={{ marginBottom: 12, color: "var(--primary)" }}
              />
              <h3 style={{ margin: "0 0 8px 0" }}>Unlock full details</h3>
              <p
                style={{
                  margin: "0 0 16px 0",
                  color: "var(--muted)",
                  maxWidth: 300,
                }}
              >
                Sign up for a free account to view full eligibility criteria and
                get direct application links to over 10,000 active grants.
              </p>
              <Link
                href="/login-signup?mode=signup"
                className="btn btn--primary"
              >
                Create free account
              </Link>
            </div>
          )}
        </article>
      </section>
    </SiteShell>
  );
}
