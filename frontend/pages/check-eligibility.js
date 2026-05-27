import { useEffect, useState } from "react";
import Link from "next/link";
import SiteShell from "../components/SiteShell";
import { apiFetch } from "../lib/api";
import styles from "./check-eligibility.module.css";

// ----- Helpers -----
const INR = new Intl.NumberFormat("en-IN");
const EN = new Intl.NumberFormat("en-US");

function toLakhCrore(n) {
  if (n == null) return "";
  const abs = Math.abs(n);
  if (abs >= 1_00_00_000)
    return `${(n / 1_00_00_000).toFixed(1).replace(/\.0$/, "")} Cr`;
  if (abs >= 1_00_000) return `${Math.round(n / 1_00_000)} L`;
  return INR.format(n);
}

function toKilo(n) {
  if (n == null) return "";
  const abs = Math.abs(n);
  if (abs >= 1_000_000)
    return `${(n / 1_000_000).toFixed(1).replace(/\.0$/, "")}M`;
  if (abs >= 1_000) return `${(n / 1_000).toFixed(1).replace(/\.0$/, "")}k`;
  return EN.format(n);
}

function formatAmount(min, max, currency) {
  const sym =
    currency === "INR"
      ? "₹"
      : currency === "USD"
        ? "$"
        : currency === "EUR"
          ? "€"
          : currency === "GBP"
            ? "£"
            : "";
  const fmt = currency === "INR" ? toLakhCrore : toKilo;
  if (min && max) return `${sym}${fmt(min)} – ${sym}${fmt(max)}`;
  if (min && !max) return `From ${sym}${fmt(min)}`;
  if (!min && max) return `Up to ${sym}${fmt(max)}`;
  return "Varies";
}

function dateLabel(startIso, endIso) {
  const opts = { day: "2-digit", month: "short", year: "numeric" };
  const end = endIso ? new Date(endIso) : null;
  const start = startIso ? new Date(startIso) : null;
  if (start && end)
    return `${start.toLocaleDateString("en-GB", opts)} – ${end.toLocaleDateString("en-GB", opts)}`;
  if (end) return `By ${end.toLocaleDateString("en-GB", opts)}`;
  return "Rolling";
}

function daysLeft(deadlineIso) {
  const now = new Date();
  const end = new Date(deadlineIso);
  const d = Math.ceil((end - now) / 86400000);
  return d;
}

function fitVariant(score) {
  if (score >= 85) return "high";
  if (score >= 70) return "ok";
  return "low";
}

const logoVariants = ["blue", "green", "violet", "amber"];

function currencySymbol(code) {
  if (code === "INR") return "₹";
  if (code === "USD") return "$";
  if (code === "EUR") return "€";
  if (code === "GBP") return "£";
  return "";
}

function initialFromText(text) {
  if (!text) return "GR";
  const parts = text.split(/\s+/).filter(Boolean);
  const first = parts[0]?.[0] || "";
  const second = parts[1]?.[0] || parts[0]?.[1] || "";
  return `${first}${second}`.toUpperCase() || "GR";
}

function normalizeGrantMatch(grant, index) {
  const fundingMin = grant.funding_amount_min
    ? Number(grant.funding_amount_min)
    : null;
  const fundingMax = grant.funding_amount_max
    ? Number(grant.funding_amount_max)
    : null;
  const fundingFixed = grant.funding_amount_fixed
    ? Number(grant.funding_amount_fixed)
    : null;
  const eligibilityList = Array.isArray(grant.eligibility_criteria)
    ? grant.eligibility_criteria
    : [];

  return {
    id: grant.grant_id || grant.id,
    name: grant.grant_name || grant.name || "Untitled grant",
    funder: grant.organization_type || grant.eligible_for || "Grant maker",
    category: grant.category || "General",
    subCategory: grant.subcategory || "",
    shortDescription:
      grant.description_short ||
      grant.description_detailed ||
      "Grant description is available on the detail page.",
    fundingMin,
    fundingMax,
    fundingFixed,
    currency: grant.currency || "USD",
    location:
      grant.location_label ||
      grant.location_country ||
      grant.location_state ||
      (grant.location_global ? "Global" : "Worldwide"),
    applicationStart: grant.application_start_date,
    applicationDeadline: grant.application_deadline,
    sourceLink: grant.source_link,
    eligibility: eligibilityList.length
      ? eligibilityList.map((text) => ({ text, met: true }))
      : [{ text: "See eligibility details in the full listing.", met: true }],
    fitScore: Math.min(
      100,
      Math.max(1, Math.round(Number(grant.match_score || 0))),
    ),
    logoInitials: initialFromText(grant.grant_name || grant.category),
    logoVariant: logoVariants[index % logoVariants.length],
  };
}

function summarizeMatches(grants) {
  const currencies = new Set(grants.map((g) => g.currency).filter(Boolean));
  const currency = currencies.size === 1 ? Array.from(currencies)[0] : null;
  let totalPool = 0;
  if (currency) {
    totalPool = grants.reduce((sum, g) => {
      const pick =
        g.fundingFixed || g.fundingMax || g.fundingMin || g.fundingFixed;
      return sum + (pick || 0);
    }, 0);
  }

  const totalPoolFormatted = currency
    ? `${currencySymbol(currency)}${
        currency === "INR" ? toLakhCrore(totalPool) : toKilo(totalPool)
      }`
    : "Multiple currencies";

  const closingSoonCount = grants.filter((g) => {
    if (!g.applicationDeadline) return false;
    const d = daysLeft(g.applicationDeadline);
    return d >= 0 && d <= 30;
  }).length;

  return { totalPoolFormatted, closingSoonCount };
}

// ----- Page -----
export default function CheckEligibility() {
  const [state, setState] = useState("empty"); // empty | loading | filled | error
  const [saved, setSaved] = useState({});
  const [stage, setStage] = useState("Pilot");
  const [results, setResults] = useState(null);
  const [errorMessage, setErrorMessage] = useState("");
  const [plan, setPlan] = useState("free");
  const [showUpgrade, setShowUpgrade] = useState(false);

  const [form, setForm] = useState({
    orgType: "Non-profit (Section 8)",
    category: "Climate & environment",
    subCategory: "",
    location: "India — Coastal",
    currency: "INR",
    fundingMin: 1_000_000,
    fundingMax: 7_500_000,
    email: "you@yourorg.org",
  });

  useEffect(() => {
    if (typeof window === "undefined") return;
    const stored = window.localStorage.getItem("aga_plan");
    if (stored) setPlan(stored.toLowerCase());
  }, []);

  async function handleSubmit(e) {
    e.preventDefault();
    if (plan === "free") {
      setShowUpgrade(true);
      return;
    }
    setErrorMessage("");
    setState("loading");

    const profile = {
      organization_type: form.orgType,
      category: form.category,
      location: form.location,
      funding_amount:
        form.fundingMin && form.fundingMax
          ? Math.round((form.fundingMin + form.fundingMax) / 2)
          : form.fundingMin || form.fundingMax || null,
      keywords_tags: [form.category, form.subCategory, stage].filter(Boolean),
      limit: 12,
    };

    const response = await apiFetch("/grants/match", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(profile),
    });

    if (!response.ok) {
      setErrorMessage("Unable to fetch matching grants. Try again.");
      setState("error");
      return;
    }

    const normalizedGrants = (response.data?.results || []).map((grant, idx) =>
      normalizeGrantMatch(grant, idx),
    );
    const summary = summarizeMatches(normalizedGrants);

    setResults({
      totalMatches: response.data?.count || normalizedGrants.length,
      totalPoolFormatted: summary.totalPoolFormatted,
      closingSoonCount: summary.closingSoonCount,
      grants: normalizedGrants,
    });
    setState("filled");
  }

  function handleReset() {
    setForm({
      orgType: "Non-profit (Section 8)",
      category: "Climate & environment",
      subCategory: "",
      location: "India — Coastal",
      currency: "INR",
      fundingMin: 1_000_000,
      fundingMax: 7_500_000,
      email: "you@yourorg.org",
    });
    setStage("Pilot");
    setState("empty");
    setResults(null);
    setErrorMessage("");
  }

  return (
    <SiteShell>
      <main className={styles.cePage}>
        {showUpgrade && (
          <div
            className={styles.modalOverlay}
            role="dialog"
            aria-modal="true"
            aria-labelledby="upgrade-title"
            onClick={() => setShowUpgrade(false)}
          >
            <div
              className={styles.modalCard}
              onClick={(e) => e.stopPropagation()}
            >
              <div className={styles.modalHeader}>
                <span className={styles.modalBadge}>Free tier</span>
                <button
                  type="button"
                  className={styles.modalClose}
                  onClick={() => setShowUpgrade(false)}
                  aria-label="Close"
                >
                  ×
                </button>
              </div>
              <h3 className={styles.modalTitle} id="upgrade-title">
                Unlock eligibility matches
              </h3>
              <p className={styles.modalCopy}>
                Upgrade to Pro or Premium to run eligibility matching and see
                ranked grants.
              </p>
              <div className={styles.modalList}>
                <span>Full eligibility scoring</span>
                <span>Priority support</span>
                <span>Unlimited match runs</span>
              </div>
              <div className={styles.modalActions}>
                <Link href="/pricing" className={styles.modalBtnPrimary}>
                  Upgrade now
                </Link>
                <button
                  type="button"
                  className={styles.modalBtnGhost}
                  onClick={() => setShowUpgrade(false)}
                >
                  Maybe later
                </button>
              </div>
            </div>
          </div>
        )}
        {/* Hero */}
        <section className={styles.hero}>
          <div className={styles.eyebrowWrap}>
            <span className={styles.eyebrow}>
              <span className={styles.dot} /> CHECK ELIGIBILITY
            </span>
          </div>
          <h1 className={styles.h1}>
            See which grants <em>match your profile</em>.
          </h1>
          <p className={styles.lede}>
            Answer a few quick questions and we’ll rank active grants by
            relevance — including eligibility, timelines and source links.
          </p>
        </section>

        {/* Two-column shell */}
        <section className={styles.shell}>
          {/* Form card */}
          <article className={styles.card}>
            <div className={styles.cardHead}>
              <div>
                <div className={styles.cardTitle}>Your profile</div>
                <div className={styles.cardSub}>
                  Tell us about your organization and needs
                </div>
              </div>
              <span className={`${styles.pill} ${styles.pillInfo}`}>
                <span className={styles.pillDot} /> Step 1 of 1
              </span>
            </div>
            <div className={styles.cardBody}>
              <form onSubmit={handleSubmit} className={styles.form}>
                {/* Org type + Category */}
                <div className={styles.grid2}>
                  <div className={styles.field}>
                    <label className={styles.label}>Organisation type</label>
                    <div className={styles.inputWrap}>
                      <span className={styles.inputIcon} aria-hidden>
                        {/* building */}
                        <svg
                          width="16"
                          height="16"
                          viewBox="0 0 24 24"
                          fill="none"
                        >
                          <path
                            d="M4 21h16M6 21V7h8v14M10 21v-4m4 4v-4m-6-6h6"
                            stroke="currentColor"
                            strokeWidth="1.8"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                        </svg>
                      </span>
                      <select
                        className={styles.input}
                        value={form.orgType}
                        onChange={(e) =>
                          setForm({ ...form, orgType: e.target.value })
                        }
                      >
                        {[
                          "Non-profit (Section 8)",
                          "Public charitable trust",
                          "Society",
                          "Social enterprise",
                          "Cooperative",
                          "Individual / Researcher",
                        ].map((o) => (
                          <option key={o} value={o}>
                            {o}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div className={styles.field}>
                    <label className={styles.label}>Category</label>
                    <div className={styles.inputWrap}>
                      <span className={styles.inputIcon} aria-hidden>
                        {/* shield */}
                        <svg
                          width="16"
                          height="16"
                          viewBox="0 0 24 24"
                          fill="none"
                        >
                          <path
                            d="M12 21c6-3 8-6 8-10V5l-8-3-8 3v6c0 4 2 7 8 10Z"
                            stroke="currentColor"
                            strokeWidth="1.8"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                        </svg>
                      </span>
                      <select
                        className={styles.input}
                        value={form.category}
                        onChange={(e) =>
                          setForm({ ...form, category: e.target.value })
                        }
                      >
                        {[
                          "Climate & environment",
                          "Education",
                          "Public health",
                          "Livelihoods & rural",
                          "Gender & girls",
                          "Arts & culture",
                          "Research & science",
                          "Technology",
                        ].map((o) => (
                          <option key={o} value={o}>
                            {o}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>

                {/* Sub-category */}
                <div className={styles.field}>
                  <div className={styles.labelRow}>
                    <label className={styles.label}>Sub-category</label>
                    <span className={styles.opt}>Optional</span>
                  </div>
                  <div className={styles.inputWrap}>
                    <span className={styles.inputIcon} aria-hidden>
                      {/* list-lines */}
                      <svg
                        width="16"
                        height="16"
                        viewBox="0 0 24 24"
                        fill="none"
                      >
                        <path
                          d="M5 7h14M5 12h14M5 17h10"
                          stroke="currentColor"
                          strokeWidth="1.8"
                          strokeLinecap="round"
                        />
                      </svg>
                    </span>
                    <select
                      className={styles.input}
                      value={form.subCategory}
                      onChange={(e) =>
                        setForm({ ...form, subCategory: e.target.value })
                      }
                    >
                      {(form.category === "Climate & environment"
                        ? [
                            "Coastal resilience",
                            "Renewable energy",
                            "Sustainability",
                            "Biodiversity",
                            "Air & water",
                          ]
                        : form.category === "Education"
                          ? [
                              "Foundational literacy",
                              "Ed-tech",
                              "Teacher support",
                              "Assessments",
                            ]
                          : ["General"]
                      ).map((o) => (
                        <option key={o} value={o}>
                          {o}
                        </option>
                      ))}
                    </select>
                  </div>
                  <p className={styles.hint}>
                    Helps us narrow matches inside your category.
                  </p>
                </div>

                {/* Location + Currency */}
                <div className={styles.grid2}>
                  <div className={styles.field}>
                    <label className={styles.label}>Location of work</label>
                    <div className={styles.inputWrap}>
                      <span className={styles.inputIcon} aria-hidden>
                        {/* pin */}
                        <svg
                          width="16"
                          height="16"
                          viewBox="0 0 24 24"
                          fill="none"
                        >
                          <path
                            d="M12 22s7-5.5 7-12a7 7 0 1 0-14 0c0 6.5 7 12 7 12Z"
                            stroke="currentColor"
                            strokeWidth="1.8"
                          />
                          <circle
                            cx="12"
                            cy="10"
                            r="2.5"
                            stroke="currentColor"
                            strokeWidth="1.8"
                          />
                        </svg>
                      </span>
                      <select
                        className={styles.input}
                        value={form.location}
                        onChange={(e) =>
                          setForm({ ...form, location: e.target.value })
                        }
                      >
                        {[
                          "India — Coastal",
                          "India — Pan-India",
                          "India — North",
                          "India — South",
                          "India — East & NE",
                          "India — West",
                          "South Asia",
                          "Global",
                        ].map((o) => (
                          <option key={o} value={o}>
                            {o}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div className={styles.field}>
                    <label className={styles.label}>Currency</label>
                    <div className={styles.inputWrap}>
                      <span className={styles.inputIcon} aria-hidden>
                        {/* rupee */}
                        <svg
                          width="16"
                          height="16"
                          viewBox="0 0 24 24"
                          fill="none"
                        >
                          <path
                            d="M7 6h10M7 10h10M7 6c2 0 4 2 4 4S11 14 7 14h2l6 4"
                            stroke="currentColor"
                            strokeWidth="1.8"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                        </svg>
                      </span>
                      <select
                        className={styles.input}
                        value={form.currency}
                        onChange={(e) =>
                          setForm({ ...form, currency: e.target.value })
                        }
                      >
                        {[
                          { v: "INR", label: "INR ₹ — Indian Rupee" },
                          { v: "USD", label: "USD $ — US Dollar" },
                          { v: "EUR", label: "EUR € — Euro" },
                          { v: "GBP", label: "GBP £ — Pound Sterling" },
                        ].map((o) => (
                          <option key={o.v} value={o.v}>
                            {o.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>

                {/* Funding need */}
                <div className={styles.field}>
                  <label className={styles.label}>Funding need (range)</label>
                  <div className={styles.rangeRow}>
                    <div className={styles.inputWrap}>
                      <span
                        className={`${styles.inputIcon} ${styles.ccy}`}
                        aria-hidden
                      >
                        ₹
                      </span>
                      <input
                        className={styles.input}
                        type="number"
                        value={form.fundingMin}
                        onChange={(e) =>
                          setForm({
                            ...form,
                            fundingMin: Number(e.target.value),
                          })
                        }
                      />
                    </div>
                    <span className={styles.dash}>—</span>
                    <div className={styles.inputWrap}>
                      <span
                        className={`${styles.inputIcon} ${styles.ccy}`}
                        aria-hidden
                      >
                        ₹
                      </span>
                      <input
                        className={styles.input}
                        type="number"
                        value={form.fundingMax}
                        onChange={(e) =>
                          setForm({
                            ...form,
                            fundingMax: Number(e.target.value),
                          })
                        }
                      />
                    </div>
                  </div>
                  <p className={styles.hint}>
                    <b>Estimated total ask</b> · we match grants that overlap
                    your range
                  </p>
                </div>

                {/* Stage chips */}
                <div className={styles.field}>
                  <label className={styles.label}>Stage of work</label>
                  <div className={styles.chips}>
                    {["Idea", "Pilot", "Scale", "Mature", "Research"].map(
                      (s) => (
                        <button
                          type="button"
                          key={s}
                          className={`${styles.chip} ${stage === s ? styles.chipActive : ""}`}
                          onClick={() => setStage(s)}
                          aria-pressed={stage === s}
                        >
                          {s}
                        </button>
                      ),
                    )}
                  </div>
                </div>

                {/* Email */}
                <div className={styles.field}>
                  <label className={styles.label}>Email for alerts</label>
                  <div className={styles.inputWrap}>
                    <span className={styles.inputIcon} aria-hidden>
                      {/* envelope */}
                      <svg
                        width="16"
                        height="16"
                        viewBox="0 0 24 24"
                        fill="none"
                      >
                        <path
                          d="M3 7.5 12 13l9-5.5M5 6h14a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2Z"
                          stroke="currentColor"
                          strokeWidth="1.8"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                    </span>
                    <input
                      className={styles.input}
                      type="email"
                      value={form.email}
                      onChange={(e) =>
                        setForm({ ...form, email: e.target.value })
                      }
                      placeholder="you@yourorg.org"
                    />
                  </div>
                  <p className={styles.hint}>
                    We’ll send your match list and weekly updates. Unsubscribe
                    anytime.
                  </p>
                </div>

                {/* Privacy row */}
                <div className={styles.privacyRow}>
                  <span className={styles.privacyIcon} aria-hidden>
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                      <path
                        d="M12 21c6-3 8-6 8-10V5l-8-3-8 3v6c0 4 2 7 8 10Z"
                        stroke="#1A7AE0"
                        strokeWidth="1.8"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </span>
                  <p>
                    Your answers only train your matches. See our{" "}
                    <Link href="/legal">Legal</Link> for details.
                  </p>
                </div>

                {/* Footer */}
                <div className={styles.formFooter}>
                  <button
                    type="button"
                    className={styles.btnGhost}
                    onClick={handleReset}
                  >
                    <span className={styles.rotateIcon} aria-hidden>
                      <svg
                        width="16"
                        height="16"
                        viewBox="0 0 24 24"
                        fill="none"
                      >
                        <path
                          d="M4 4v6h6M20 20v-6h-6M20 10a8 8 0 0 0-14-4M4 14a8 8 0 0 0 14 4"
                          stroke="currentColor"
                          strokeWidth="1.8"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                    </span>
                    Reset
                  </button>
                  <button type="submit" className={styles.btnPrimary}>
                    Find matching grants
                    <span className={styles.arrowIcon} aria-hidden>
                      <svg
                        width="16"
                        height="16"
                        viewBox="0 0 24 24"
                        fill="none"
                      >
                        <path
                          d="M5 12h14M13 5l7 7-7 7"
                          stroke="currentColor"
                          strokeWidth="1.8"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                    </span>
                  </button>
                </div>
              </form>
            </div>
          </article>

          {/* Results card */}
          <article className={styles.card}>
            <div className={styles.cardHead}>
              <div>
                <div className={styles.cardTitle}>Match results</div>
                <div className={styles.cardSub}>
                  {state === "empty"
                    ? "Submit the form to see grants ranked by fit"
                    : state === "loading"
                      ? "Finding best matches..."
                      : state === "error"
                        ? "We could not load matches"
                        : `Updated · ${results?.totalMatches || 0} grants ranked by relevance`}
                </div>
              </div>
              <span
                className={`${styles.pill} ${state === "empty" ? styles.pillIdle : styles.pillLive}`}
              >
                <span className={styles.pillDot} />{" "}
                {state === "empty"
                  ? "Awaiting input"
                  : state === "loading"
                    ? "Loading"
                    : state === "error"
                      ? "Error"
                      : "Live"}
              </span>
            </div>

            {/* Empty state */}
            <div
              className={state === "empty" ? styles.cardBody : styles.isHidden}
              id="state-empty"
            >
              <div className={styles.emptyWrap}>
                <div className={styles.illus} aria-hidden>
                  <svg
                    width="220"
                    height="140"
                    viewBox="0 0 220 140"
                    fill="none"
                  >
                    <defs>
                      <radialGradient
                        id="halo"
                        cx="0"
                        cy="0"
                        r="1"
                        gradientUnits="userSpaceOnUse"
                        gradientTransform="translate(110 70) rotate(90) scale(70 110)"
                      >
                        <stop stopColor="#3395FF" stopOpacity="0.18" />
                        <stop offset="1" stopColor="#3395FF" stopOpacity="0" />
                      </radialGradient>
                    </defs>
                    <rect
                      x="0"
                      y="0"
                      width="220"
                      height="140"
                      fill="url(#halo)"
                    />
                    <circle cx="40" cy="60" r="30" fill="#EAF4FF" />
                    <circle
                      cx="180"
                      cy="80"
                      r="36"
                      fill="#CCE4FF"
                      fillOpacity="0.6"
                    />
                    <g>
                      <rect
                        x="70"
                        y="44"
                        width="80"
                        height="58"
                        rx="10"
                        fill="#fff"
                        stroke="#E1E3E8"
                        strokeWidth="1.5"
                      />
                      <rect
                        x="82"
                        y="58"
                        width="56"
                        height="6"
                        rx="3"
                        fill="#CCE4FF"
                      />
                      <rect
                        x="82"
                        y="70"
                        width="46"
                        height="6"
                        rx="3"
                        fill="#EDEEF1"
                      />
                      <rect
                        x="82"
                        y="82"
                        width="34"
                        height="6"
                        rx="3"
                        fill="#EDEEF1"
                      />
                    </g>
                    <g>
                      <circle
                        cx="150"
                        cy="40"
                        r="7"
                        fill="#3395FF"
                        fillOpacity="0.15"
                      />
                      <text
                        x="150"
                        y="43"
                        textAnchor="middle"
                        fontFamily="Inter, system-ui, sans-serif"
                        fontWeight="700"
                        fontSize="9"
                        fill="#1561B8"
                      >
                        96
                      </text>
                    </g>
                    <g stroke="#3395FF" strokeWidth="2.5">
                      <circle cx="56" cy="32" r="11" fill="none" />
                      <line
                        x1="64"
                        y1="40"
                        x2="74"
                        y2="50"
                        strokeLinecap="round"
                      />
                    </g>
                    <g fill="#3395FF">
                      <circle cx="30" cy="24" r="3" fillOpacity="0.6" />
                      <circle cx="188" cy="28" r="4" fillOpacity="0.4" />
                      <circle cx="196" cy="112" r="5" fillOpacity="0.5" />
                      <circle cx="18" cy="112" r="4" fillOpacity="0.35" />
                    </g>
                  </svg>
                </div>
                <h3 className={styles.emptyH3}>
                  Find grants <em>built for your work</em>
                </h3>
                <p className={styles.emptySub}>
                  Fill out the form on the left and we’ll match you against
                  12,840 active grants — including eligibility, deadlines and
                  source links.
                </p>
                <div className={styles.hintTiles}>
                  <div className={styles.tile}>
                    <span className={styles.tileIcon} aria-hidden>
                      <svg
                        width="16"
                        height="16"
                        viewBox="0 0 24 24"
                        fill="none"
                      >
                        <circle
                          cx="11"
                          cy="11"
                          r="7"
                          stroke="currentColor"
                          strokeWidth="1.8"
                        />
                        <path
                          d="m20 20-4-4"
                          stroke="currentColor"
                          strokeWidth="1.8"
                          strokeLinecap="round"
                        />
                      </svg>
                    </span>
                    <div className={styles.tileLabel}>Pool size</div>
                    <div className={styles.tileValue}>12,840 grants</div>
                  </div>
                  <div className={styles.tile}>
                    <span className={styles.tileIcon} aria-hidden>
                      <svg
                        width="16"
                        height="16"
                        viewBox="0 0 24 24"
                        fill="none"
                      >
                        <circle
                          cx="12"
                          cy="12"
                          r="9"
                          stroke="currentColor"
                          strokeWidth="1.8"
                        />
                        <path
                          d="M12 7v5l3 2"
                          stroke="currentColor"
                          strokeWidth="1.8"
                          strokeLinecap="round"
                        />
                      </svg>
                    </span>
                    <div className={styles.tileLabel}>Updated</div>
                    <div className={styles.tileValue}>Daily · 9am IST</div>
                  </div>
                  <div className={styles.tile}>
                    <span className={styles.tileIcon} aria-hidden>
                      <svg
                        width="16"
                        height="16"
                        viewBox="0 0 24 24"
                        fill="none"
                      >
                        <path
                          d="M12 21c6-3 8-6 8-10V5l-8-3-8 3v6c0 4 2 7 8 10Z"
                          stroke="currentColor"
                          strokeWidth="1.8"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                    </span>
                    <div className={styles.tileLabel}>Privacy</div>
                    <div className={styles.tileValue}>Never sold</div>
                  </div>
                </div>
              </div>
            </div>

            <div
              className={
                state === "loading" ? styles.cardBody : styles.isHidden
              }
              id="state-loading"
            >
              <div className={styles.emptyWrap}>
                <h3 className={styles.emptyH3}>Finding your matches...</h3>
                <p className={styles.emptySub}>
                  We are ranking grants by eligibility and fit. This takes a few
                  seconds.
                </p>
              </div>
            </div>

            <div
              className={state === "error" ? styles.cardBody : styles.isHidden}
              id="state-error"
            >
              <div className={styles.emptyWrap}>
                <h3 className={styles.emptyH3}>We hit a snag</h3>
                <p className={styles.emptySub}>
                  {errorMessage || "Unable to load matches right now."}
                </p>
              </div>
            </div>

            {/* Filled state */}
            <div
              className={state === "filled" ? styles.cardBody : styles.isHidden}
              id="state-filled"
            >
              {/* Match stats strip */}
              <div className={styles.statsStrip}>
                <div className={styles.stat}>
                  <div className={styles.statNum}>
                    {results?.totalMatches || 0}
                  </div>
                  <div className={styles.statLabel}>Matches</div>
                </div>
                <div className={styles.stat}>
                  <div className={styles.statNum}>
                    {results?.totalPoolFormatted || "0"}
                  </div>
                  <div className={styles.statLabel}>Total pool</div>
                </div>
                <div className={styles.stat}>
                  <div className={styles.statNum}>
                    {results?.closingSoonCount || 0}
                  </div>
                  <div className={styles.statLabel}>Closing in 30d</div>
                </div>
              </div>

              {/* Match list */}
              <div className={styles.matchList}>
                {(results?.grants || [])
                  .filter((g) => g.fitScore >= 70)
                  .slice(0, 3)
                  .map((g) => {
                    const d = daysLeft(g.applicationDeadline);
                    const fit = fitVariant(g.fitScore);
                    const urgencyClass =
                      d < 7
                        ? styles.urgencyUrgent
                        : d < 30
                          ? styles.urgencySoon
                          : styles.urgencyFar;
                    return (
                      <article
                        className={styles.matchCard}
                        key={g.id}
                        data-grant-id={g.id}
                      >
                        {/* Top row */}
                        <div className={styles.topRow}>
                          <div
                            className={`${styles.logo} ${styles[`logo--${g.logoVariant || "blue"}`]}`}
                          >
                            {g.logoInitials}
                          </div>
                          <div className={styles.midCol}>
                            <span className={styles.idBadge}>{g.id}</span>
                            <h3 className={styles.title}>{g.name}</h3>
                            <div className={styles.orgMeta}>
                              <span>{g.funder}</span>
                              <span className={styles.sep} />
                              <span className={styles.cat}>{g.category}</span>
                              {g.subCategory && (
                                <>
                                  <span className={styles.sep} />
                                  <span className={styles.subCat}>
                                    {g.subCategory}
                                  </span>
                                </>
                              )}
                            </div>
                          </div>
                          <div className={styles.rightCol}>
                            <span
                              className={`${styles.scorePill} ${fit === "high" ? styles.fitHigh : styles.fitOk}`}
                            >
                              <span className={styles.pillDot} /> {g.fitScore}%
                            </span>
                            <div
                              className={`${styles.urgency} ${urgencyClass}`}
                            >
                              <b>{d}</b> days left
                            </div>
                          </div>
                        </div>

                        {/* Description */}
                        <div className={styles.desc}>{g.shortDescription}</div>

                        {/* Facts */}
                        <div className={styles.facts}>
                          <div className={styles.fact}>
                            <div className={styles.factLabel}>
                              Funding amount
                            </div>
                            <div className={styles.factValue}>
                              {formatAmount(
                                g.fundingMin,
                                g.fundingMax,
                                g.currency,
                              )}
                            </div>
                          </div>
                          <div className={styles.fact}>
                            <div className={styles.factLabel}>Location</div>
                            <div
                              className={`${styles.factValue} ${styles.weak}`}
                            >
                              {g.location}
                            </div>
                          </div>
                          <div className={styles.fact}>
                            <div className={styles.factLabel}>
                              Application window
                            </div>
                            <div
                              className={`${styles.factValue} ${styles.weak}`}
                            >
                              {dateLabel(
                                g.applicationStart,
                                g.applicationDeadline,
                              )}
                            </div>
                          </div>
                          <div className={styles.fact}>
                            <div className={styles.factLabel}>Currency</div>
                            <div
                              className={`${styles.factValue} ${styles.weak}`}
                            >
                              {g.currency} (
                              <span className={styles.ccy}>
                                {currencySymbol(g.currency)}
                              </span>
                              )
                            </div>
                          </div>
                        </div>

                        {/* Eligibility */}
                        <div className={styles.eligibility}>
                          <div className={styles.elHead}>
                            Eligibility · you meet{" "}
                            {g.eligibility.filter((e) => e.met).length} of{" "}
                            {g.eligibility.length}
                          </div>
                          <ul className={styles.elList}>
                            {g.eligibility.map((e, i) => (
                              <li
                                key={i}
                                className={!e.met ? styles.miss : undefined}
                              >
                                {e.text}
                              </li>
                            ))}
                          </ul>
                        </div>

                        {/* Actions */}
                        <div className={styles.actions}>
                          <Link
                            href={`/grant/${encodeURIComponent(g.id)}`}
                            className={styles.btnMiniPrimary}
                          >
                            View details
                            <span aria-hidden className={styles.arrowIcon}>
                              <svg
                                width="14"
                                height="14"
                                viewBox="0 0 24 24"
                                fill="none"
                              >
                                <path
                                  d="M5 12h14M13 5l7 7-7 7"
                                  stroke="currentColor"
                                  strokeWidth="1.8"
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                />
                              </svg>
                            </span>
                          </Link>
                          <a
                            href={g.sourceLink}
                            target="_blank"
                            rel="noopener noreferrer"
                            className={styles.btnMiniGhost}
                            aria-label="View source"
                          >
                            <span aria-hidden className={styles.extIcon}>
                              <svg
                                width="14"
                                height="14"
                                viewBox="0 0 24 24"
                                fill="none"
                              >
                                <path
                                  d="M14 3h7v7M10 14 21 3M21 14v7h-7"
                                  stroke="currentColor"
                                  strokeWidth="1.8"
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                />
                              </svg>
                            </span>
                            <span className={styles.hideBelow420}>Source</span>
                          </a>
                          <button
                            type="button"
                            className={styles.btnMiniGhost}
                            onClick={() =>
                              setSaved((s) => ({ ...s, [g.id]: !s[g.id] }))
                            }
                            aria-label="Save"
                          >
                            <span
                              aria-hidden
                              className={styles.bookmarkIcon}
                              data-active={!!saved[g.id]}
                            >
                              <svg
                                width="14"
                                height="14"
                                viewBox="0 0 24 24"
                                fill="none"
                              >
                                <path
                                  d="M6 3h12v18l-6-4-6 4V3Z"
                                  stroke="currentColor"
                                  strokeWidth="1.8"
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                />
                              </svg>
                            </span>
                            <span className={styles.hideBelow420}>
                              {saved[g.id] ? "Saved" : "Save"}
                            </span>
                          </button>
                        </div>
                      </article>
                    );
                  })}
              </div>

              {/* Results footer */}
              <div className={styles.resultsFooter}>
                <div className={styles.resultsMeta}>
                  Showing top 3 of <b>{results?.totalMatches || 0} matches</b> ·
                  ranked by fit
                </div>
                <Link href="/find" className={styles.viewAll}>
                  View all matches →
                </Link>
              </div>
            </div>
          </article>
        </section>
      </main>
    </SiteShell>
  );
}
