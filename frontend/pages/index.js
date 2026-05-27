import Link from "next/link";
import { motion } from "framer-motion";
import {
  FiArrowRight,
  FiSearch,
  FiShield,
  FiTrendingUp,
  FiUsers,
} from "react-icons/fi";
import SiteShell from "../components/SiteShell";
import HowItWorksTimeline from "../components/HowItWorksTimeline";
import { fetchJSON } from "../lib/api";

const trustItems = [
  {
    title: "Verified sources only",
    text: "Every grant links back to an official or trusted source.",
    icon: FiShield,
  },
  {
    title: "No fake grants",
    text: "Keep the directory clean and trustworthy for every user.",
    icon: FiSearch,
  },
  {
    title: "Real funding opportunities",
    text: "Focus on live grants that users can actually pursue.",
    icon: FiTrendingUp,
  },
];

const steps = ["Enter your details", "We match grants", "Get alerts", "Apply"];

function formatFunding(grant) {
  if (grant.funding_amount_fixed) {
    return `${grant.currency || "USD"} ${grant.funding_amount_fixed}`;
  }

  if (grant.funding_amount_min && grant.funding_amount_max) {
    return `${grant.currency || "USD"} ${grant.funding_amount_min} - ${grant.funding_amount_max}`;
  }

  if (grant.funding_amount_min) {
    return `${grant.currency || "USD"} ${grant.funding_amount_min}+`;
  }

  return `${grant.currency || "USD"} Funding varies`;
}

export default function Home({ grants }) {
  const featuredGrants = grants.slice(0, 5);

  return (
    <SiteShell>
      <section className="hero">
        <div className="hero__copy">
          <motion.div
            className="eyebrow"
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
          >
            Grant Support
          </motion.div>

          <motion.h1
            className="hero__title"
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.05 }}
          >
            Find Grants You Actually Qualify For
          </motion.h1>

          <motion.p
            className="hero__subtitle"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.12 }}
          >
            Discover verified funding opportunities for nonprofits, startups,
            and businesses.
          </motion.p>

          <motion.div
            className="hero__actions"
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.18 }}
          >
            <Link className="btn btn--primary" href="/find">
              Find Grants <FiArrowRight />
            </Link>
            <Link className="btn btn--ghost" href="/check-eligibility">
              Check Eligibility
            </Link>
          </motion.div>

          <div className="hero__stats">
            <div className="stat-pill stat-pill--wide">
              <strong>Verified</strong>
              <span>Sources only</span>
            </div>
            <div className="stat-pill stat-pill--wide">
              <strong>No fake</strong>
              <span>Grant listings</span>
            </div>
            <div className="stat-pill stat-pill--wide">
              <strong>Real</strong>
              <span>Funding opportunities</span>
            </div>
          </div>
        </div>

        <motion.div
          className="hero__panel"
          initial={{ opacity: 0, x: 26 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.7, delay: 0.1 }}
        >
          <div className="hero__panel-top">
            <div>
              <span className="panel-label">Quick snapshot</span>
              <h3>Trusted grant discovery, simplified</h3>
            </div>
            <div className="panel-badge">Live</div>
          </div>

          <div className="panel-card panel-card--highlight">
            <span className="panel-card__tag">Best fit</span>
            <h4>Search grants by eligibility</h4>
            <p>
              Filter by funding amount, category, location, and deadline to
              reduce search noise.
            </p>
            <div className="panel-card__meta">
              <span>Nonprofits</span>
              <span>Startups</span>
              <span>Businesses</span>
            </div>
          </div>

          <div className="panel-card panel-card--soft">
            <div className="panel-card__row">
              <FiUsers />
              <div>
                <strong>Get alerts</strong>
                <p>Notify users when a grant matches their profile.</p>
              </div>
            </div>
          </div>
        </motion.div>
      </section>

      <section className="section-block">
        <div className="section-head">
          <div>
            <span className="eyebrow">Trust</span>
            <h2>Built on verified sources and real opportunities</h2>
          </div>
        </div>

        <div className="feature-grid">
          {trustItems.map((item, index) => {
            const Icon = item.icon;
            return (
              <motion.article
                className="feature-card"
                key={item.title}
                initial={{ opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.35 }}
                transition={{ duration: 0.45, delay: index * 0.08 }}
              >
                <div className="feature-card__icon">
                  <Icon />
                </div>
                <h3>{item.title}</h3>
                <p>{item.text}</p>
              </motion.article>
            );
          })}
        </div>
      </section>

      <section className="section-block" id="how-it-works">
        <HowItWorksTimeline />
      </section>

      <section className="section-block section-block--compact">
        <div className="section-head">
          <div>
            <span className="eyebrow">Featured grants</span>
            <h2>Current opportunities worth reviewing</h2>
          </div>
          <Link href="/find" className="section-link">
            View All Grants <FiArrowRight />
          </Link>
        </div>

        <div className="grant-grid">
          {featuredGrants.map((grant) => (
            <article className="grant-card" key={grant.id}>
              <div className="grant-card__top">
                <span className="grant-chip">{grant.category}</span>
                <span className="grant-id">{grant.grant_id}</span>
              </div>
              <h3>{grant.grant_name}</h3>
              <p>
                {grant.description_short ||
                  grant.description_detailed ||
                  "A newly added grant opportunity."}
              </p>
              <div className="grant-card__meta">
                <span>{formatFunding(grant)}</span>
                <span>
                  Deadline: {grant.application_deadline || "Coming soon"}
                </span>
              </div>
              <Link
                href={`/grant/${grant.grant_id || grant.id}`}
                className="text-link"
              >
                View details
              </Link>
            </article>
          ))}
        </div>
      </section>

      <section className="section-block">
        <div className="detail-hero">
          <span className="eyebrow">CTA</span>
          <h2>Get Free Grant List and Start Finding Grants.</h2>
          <p>
            Use the search, review the featured opportunities, and move toward
            the grants that fit your mission.
          </p>
          <div className="hero__actions">
            <Link className="btn btn--primary" href="/lead-magnet">
              Get Free Grant List
            </Link>
            <Link className="btn btn--ghost" href="/find">
              Start Finding Grants
            </Link>
          </div>
        </div>
      </section>

      <section className="section-block section-block--compact">
        <div className="gwc-banner">
          Need help applying?{" "}
          <a
            href="https://grantwritingcompany.com"
            target="_blank"
            rel="noreferrer"
          >
            GrantWritingCompany.com
          </a>
        </div>
      </section>
    </SiteShell>
  );
}

export async function getServerSideProps() {
  const grantsRes = await fetchJSON("/grants");
  const grantsData =
    grantsRes && grantsRes.grants
      ? grantsRes.grants
      : Array.isArray(grantsRes)
        ? grantsRes
        : [];
  return { props: { grants: grantsData } };
}
