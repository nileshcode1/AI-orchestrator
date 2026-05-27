import React, { useState, useEffect } from "react";
import Head from "next/head";
import SiteShell from "../../components/SiteShell";
import styles from "./styles.module.css";

const ShieldIcon = () => (
  <svg
    width="18"
    height="18"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path>
    <path d="m9 12 2 2 4-4"></path>
  </svg>
);

const InfoIcon = () => (
  <svg
    width="18"
    height="18"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <circle cx="12" cy="12" r="10"></circle>
    <line x1="12" y1="16" x2="12" y2="12"></line>
    <line x1="12" y1="8" x2="12.01" y2="8"></line>
  </svg>
);

const ArrowRightIcon = () => (
  <svg
    width="16"
    height="16"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <line x1="5" y1="12" x2="19" y2="12"></line>
    <polyline points="12 5 19 12 12 19"></polyline>
  </svg>
);

export default function LegalPage() {
  const [activeTab, setActiveTab] = useState("privacy");
  const [activeSection, setActiveSection] = useState("");

  // Scroll-spy observer
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        // Find the visible section
        const visibleEntries = entries.filter((e) => e.isIntersecting);
        if (visibleEntries.length > 0) {
          // If multiple, pick the first one from top
          setActiveSection(visibleEntries[0].target.id);
        }
      },
      { rootMargin: "-20% 0px -70% 0px" },
    );

    // Only observe the h3s inside the active tab
    const selector =
      activeTab === "privacy" ? "#privacy-doc h3[id]" : "#terms-doc h3[id]";
    const headings = document.querySelectorAll(selector);
    headings.forEach((h) => observer.observe(h));

    // Initialize first section if none active
    if (headings.length > 0 && !activeSection) {
      setActiveSection(headings[0].id);
    }

    return () => headings.forEach((h) => observer.unobserve(h));
  }, [activeTab]);

  // Handle smooth scroll to section
  const scrollToAnchor = (e, id) => {
    e.preventDefault();
    const el = document.getElementById(id);
    if (el) {
      const y = el.getBoundingClientRect().top + window.scrollY - 24;
      window.scrollTo({ top: y, behavior: "smooth" });
      setActiveSection(id);
    }
  };

  const handleFooterSwitch = (tab) => {
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  // Navigations data
  const privacyTOC = [
    { id: "p-1", label: "Information we collect" },
    { id: "p-2", label: "How we use information" },
    { id: "p-3", label: "Sharing & disclosure" },
    { id: "p-4", label: "Cookies & tracking" },
    { id: "p-5", label: "Data retention" },
    { id: "p-6", label: "Your rights & choices" },
    { id: "p-7", label: "Security" },
    { id: "p-8", label: "Contact us" },
  ];

  const termsTOC = [
    { id: "t-1", label: "Acceptance of terms" },
    { id: "t-2", label: "The service" },
    { id: "t-3", label: "Your account" },
    { id: "t-4", label: "Acceptable use" },
    { id: "t-5", label: "Plans & payment" },
    { id: "t-6", label: "Intellectual property" },
    { id: "t-7", label: "Third-party content" },
    { id: "t-8", label: "Disclaimers" },
    { id: "t-9", label: "Liability & indemnity" },
    { id: "t-10", label: "Governing law" },
  ];

  return (
    <SiteShell>
      <div className={styles.pageWrapper}>
        <Head>
          <title>Legal | MVP Grant</title>
        </Head>

        {/* 1. Hero header */}
        <header className={styles.hero}>
          <div className={styles.legalPill}>
            <div className={styles.dot}></div>
            LEGAL
          </div>
          <h1 className={styles.h1}>
            Our <em className={styles.italicAccent}>privacy</em> & the{" "}
            <em className={styles.italicAccent}>terms</em> we operate by.
          </h1>
        </header>

        {/* 2. Tab toggle */}
        <div className={styles.tabToggle}>
          <div className={styles.tabInner}>
            <button
              type="button"
              className={`${styles.tabBtn} ${activeTab === "privacy" ? styles.tabBtnActive : ""}`}
              onClick={() => setActiveTab("privacy")}
            >
              Privacy Policy
            </button>
            <button
              type="button"
              className={`${styles.tabBtn} ${activeTab === "terms" ? styles.tabBtnActive : ""}`}
              onClick={() => setActiveTab("terms")}
            >
              Terms of Service
            </button>
          </div>
        </div>

        {/* 3. Two-column shell */}
        <div className={styles.contentShell}>
          {/* 4. Sticky TOC */}
          <aside className={styles.stickyTOC}>
            {/* Privacy TOC */}
            <div className={activeTab === "privacy" ? "" : styles.isHidden}>
              <p className={styles.tocLabel}>PRIVACY · 8 SECTIONS</p>
              <ol className={styles.tocList}>
                {privacyTOC.map((item) => (
                  <li key={item.id} className={styles.tocItem}>
                    <a
                      href={`#${item.id}`}
                      className={`${styles.tocLink} ${activeSection === item.id ? styles.tocLinkActive : ""}`}
                      onClick={(e) => scrollToAnchor(e, item.id)}
                    >
                      {item.label}
                    </a>
                  </li>
                ))}
              </ol>
            </div>

            {/* Terms TOC */}
            <div className={activeTab === "terms" ? "" : styles.isHidden}>
              <p className={styles.tocLabel}>TERMS · 10 SECTIONS</p>
              <ol className={styles.tocList}>
                {termsTOC.map((item) => (
                  <li key={item.id} className={styles.tocItem}>
                    <a
                      href={`#${item.id}`}
                      className={`${styles.tocLink} ${activeSection === item.id ? styles.tocLinkActive : ""}`}
                      onClick={(e) => scrollToAnchor(e, item.id)}
                    >
                      {item.label}
                    </a>
                  </li>
                ))}
              </ol>
            </div>
          </aside>

          {/* 5. Document body card */}
          <article className={styles.docCard}>
            {/* PRIVACY POLICY DOC */}
            <div
              id="privacy-doc"
              className={activeTab === "privacy" ? "" : styles.isHidden}
            >
              <div className={styles.introBlock}>
                <h2 className={styles.h2}>
                  Privacy <em className={styles.italicAccent}>Policy</em>
                </h2>
                <p className={styles.introP}>
                  This policy explains how GrantFinder Technologies Pvt. Ltd.
                  ("GrantFinder", "we", "us") collects, uses, shares and
                  protects information when you visit our website, create an
                  account, or use our grant-discovery services. We've kept the
                  language plain — no fine print games. By using GrantFinder you
                  agree to the practices described here.
                </p>
              </div>

              <div className={styles.callout}>
                <div className={styles.calloutIcon}>
                  <ShieldIcon />
                </div>
                <div>
                  <h3 className={styles.calloutTitle}>In short</h3>
                  <p className={styles.calloutBody}>
                    We collect only what we need to find you better grants,
                    never sell your data, encrypt everything in transit and at
                    rest, and let you export or delete your account at any time
                    from Settings → Privacy.
                  </p>
                </div>
              </div>

              <section>
                <h3 id="p-1" className={styles.h3}>
                  <div className={styles.numChip}>01</div>
                  Information we collect
                </h3>
                <p className={styles.bodyP}>
                  We collect three categories of information — only what's
                  necessary to operate the service and improve your grant
                  matches.
                </p>
                <h4 className={styles.h4}>You give us directly</h4>
                <ul className={styles.bulletList}>
                  <li className={styles.bulletItem}>
                    <strong>Account details</strong> — your name, email,
                    password (hashed), and organisation name when you create an
                    account.
                  </li>
                  <li className={styles.bulletItem}>
                    <strong>Profile data</strong> — mission area, region of
                    work, organisation size, registration number (Section 8 /
                    Trust / Society), and stage of funding need.
                  </li>
                  <li className={styles.bulletItem}>
                    <strong>Application content</strong> — drafts, attachments
                    and notes you save inside GrantFinder when preparing a grant
                    application.
                  </li>
                  <li className={styles.bulletItem}>
                    <strong>Communications</strong> — messages you send to
                    support, feedback you submit, and replies to our emails.
                  </li>
                </ul>

                <h4 className={styles.h4}>We collect automatically</h4>
                <ul className={styles.bulletList}>
                  <li className={styles.bulletItem}>
                    <strong>Device & log data</strong> — IP address, browser
                    type, OS, device identifiers, referring URL and pages
                    visited.
                  </li>
                  <li className={styles.bulletItem}>
                    <strong>Usage events</strong> — search queries, filters
                    applied, grants viewed, saved, dismissed, or shared. This
                    drives recommendations.
                  </li>
                  <li className={styles.bulletItem}>
                    <strong>Cookies & similar</strong> — see Section 4 for the
                    full list and how to control them.
                  </li>
                </ul>

                <h4 className={styles.h4}>From third parties</h4>
                <ul className={styles.bulletList}>
                  <li className={styles.bulletItem}>
                    <strong>Sign-in providers</strong> — when you use Google or
                    Apple to sign in, we receive your name, email, and profile
                    photo.
                  </li>
                  <li className={styles.bulletItem}>
                    <strong>Public registries</strong> — verification of your
                    organisation's registration details against public Indian
                    regulatory databases (NGO Darpan, MCA).
                  </li>
                </ul>
              </section>

              <section>
                <h3 id="p-2" className={styles.h3}>
                  <div className={styles.numChip}>02</div>
                  How we use information
                </h3>
                <p className={styles.bodyP}>
                  We use the information we collect for the following purposes —
                  and nothing else:
                </p>
                <ul className={styles.bulletList}>
                  <li className={styles.bulletItem}>
                    <strong>Provide the service</strong> — authenticate you, run
                    searches, deliver grant alerts, save bookmarks, and host
                    your application drafts.
                  </li>
                  <li className={styles.bulletItem}>
                    <strong>Personalise matches</strong> — rank grants by
                    relevance to your mission, region, and stage. Matching is
                    rules-based; we do not run automated decisions that produce
                    legal effects on you.
                  </li>
                  <li className={styles.bulletItem}>
                    <strong>Improve the product</strong> — analyse aggregated
                    usage to fix bugs, ship features, and understand which
                    grants are useful.
                  </li>
                  <li className={styles.bulletItem}>
                    <strong>Send communications</strong> — transactional emails
                    (account, deadlines), product updates, and your weekly grant
                    digest. You can unsubscribe from non-transactional emails
                    any time.
                  </li>
                  <li className={styles.bulletItem}>
                    <strong>Keep things safe</strong> — detect fraud, abuse,
                    scraping, and enforce our Terms of Service.
                  </li>
                  <li className={styles.bulletItem}>
                    <strong>Comply with law</strong> — respond to lawful
                    requests from courts, regulators, and tax authorities.
                  </li>
                </ul>
              </section>

              <section>
                <h3 id="p-3" className={styles.h3}>
                  <div className={styles.numChip}>03</div>
                  Sharing & disclosure
                </h3>
                <p className={styles.bodyP}>
                  We do not sell your personal data. We share information only
                  in these limited cases:
                </p>
                <ul className={styles.bulletList}>
                  <li className={styles.bulletItem}>
                    <strong>Service providers</strong> — cloud hosting (AWS
                    Mumbai region), email delivery (Postmark), error monitoring
                    (Sentry), and analytics (PostHog self-hosted). All are bound
                    by data-processing agreements.
                  </li>
                  <li className={styles.bulletItem}>
                    <strong>Funders you apply to</strong> — only the application
                    content you explicitly submit, and only the fields the
                    funder has requested. We do not pre-share your profile.
                  </li>
                  <li className={styles.bulletItem}>
                    <strong>Business transfers</strong> — if GrantFinder is
                    acquired or merges with another entity, your data moves
                    under the same protections; we'll email you 30 days in
                    advance.
                  </li>
                  <li className={styles.bulletItem}>
                    <strong>Legal requests</strong> — when required by Indian
                    law, a valid court order, or to protect the safety of our
                    users.
                  </li>
                </ul>
              </section>

              <section>
                <h3 id="p-4" className={styles.h3}>
                  <div className={styles.numChip}>04</div>
                  Cookies & tracking
                </h3>
                <p className={styles.bodyP}>
                  We use a small set of cookies. You can manage them from the
                  cookie banner shown on your first visit, or anytime from
                  Settings → Cookies.
                </p>
                <dl className={styles.defTable}>
                  <div className={styles.defRow}>
                    <dt className={styles.defTerm}>Strictly necessary</dt>
                    <dd className={styles.defDesc}>
                      Session ID, CSRF token, and auth cookies — required for
                      login. Cannot be disabled.
                    </dd>
                  </div>
                  <div className={styles.defRow}>
                    <dt className={styles.defTerm}>Preferences</dt>
                    <dd className={styles.defDesc}>
                      Remember your language, region and density preferences.
                      Optional.
                    </dd>
                  </div>
                  <div className={styles.defRow}>
                    <dt className={styles.defTerm}>Analytics</dt>
                    <dd className={styles.defDesc}>
                      Anonymised usage events via self-hosted PostHog. No
                      third-party trackers. Optional.
                    </dd>
                  </div>
                </dl>
              </section>

              <section>
                <h3 id="p-5" className={styles.h3}>
                  <div className={styles.numChip}>05</div>
                  Data retention
                </h3>
                <p className={styles.bodyP}>
                  We keep your information only for as long as we need it.
                  Specific periods:
                </p>
                <ul className={styles.bulletList}>
                  <li className={styles.bulletItem}>
                    <strong>Active accounts</strong> — for the lifetime of your
                    account.
                  </li>
                  <li className={styles.bulletItem}>
                    <strong>Closed accounts</strong> — deleted within 30 days of
                    your closure request, except where retention is required
                    (e.g. invoices for 7 years under the Income Tax Act).
                  </li>
                  <li className={styles.bulletItem}>
                    <strong>Backups</strong> — encrypted backups are rotated out
                    within 90 days.
                  </li>
                  <li className={styles.bulletItem}>
                    <strong>Logs</strong> — retained for 30 days for security
                    purposes, then anonymised.
                  </li>
                </ul>
              </section>

              <section>
                <h3 id="p-6" className={styles.h3}>
                  <div className={styles.numChip}>06</div>
                  Your rights & choices
                </h3>
                <p className={styles.bodyP}>
                  Under India's DPDP Act, 2023 and applicable laws, you have the
                  right to:
                </p>
                <ul className={styles.bulletList}>
                  <li className={styles.bulletItem}>
                    Access a copy of the personal data we hold about you.
                  </li>
                  <li className={styles.bulletItem}>
                    Correct inaccurate or incomplete data.
                  </li>
                  <li className={styles.bulletItem}>
                    Erase your account and associated data.
                  </li>
                  <li className={styles.bulletItem}>
                    Withdraw consent for non-essential processing such as
                    marketing emails.
                  </li>
                  <li className={styles.bulletItem}>
                    Export a portable JSON archive of your profile and saved
                    grants.
                  </li>
                  <li className={styles.bulletItem}>
                    Nominate a person to exercise these rights on your behalf in
                    case of incapacity or death.
                  </li>
                </ul>
                <p className={styles.bodyP}>
                  Exercise any of these from <strong>Settings → Privacy</strong>
                  , or email{" "}
                  <a
                    href="mailto:privacy@grantfinder.in"
                    className={styles.inlineLink}
                  >
                    privacy@grantfinder.in
                  </a>
                  . We respond within 30 days.
                </p>
              </section>

              <section>
                <h3 id="p-7" className={styles.h3}>
                  <div className={styles.numChip}>07</div>
                  Security
                </h3>
                <p className={styles.bodyP}>
                  We protect your data with commercially reasonable safeguards,
                  including:
                </p>
                <ul className={styles.bulletList}>
                  <li className={styles.bulletItem}>
                    TLS 1.3 for all data in transit.
                  </li>
                  <li className={styles.bulletItem}>
                    AES-256 encryption for data at rest, including database,
                    file storage, and backups.
                  </li>
                  <li className={styles.bulletItem}>
                    Argon2id password hashing with per-user salts.
                  </li>
                  <li className={styles.bulletItem}>
                    Quarterly third-party security audits and continuous
                    vulnerability scanning.
                  </li>
                  <li className={styles.bulletItem}>
                    Role-based access control with audit logs; only on-call
                    engineers can access production data, and only for incident
                    response.
                  </li>
                </ul>
                <p className={styles.bodyP}>
                  No system is perfect — if you believe your account has been
                  compromised, contact{" "}
                  <a
                    href="mailto:security@grantfinder.in"
                    className={styles.inlineLink}
                  >
                    security@grantfinder.in
                  </a>{" "}
                  immediately.
                </p>
              </section>

              <section>
                <h3 id="p-8" className={styles.h3}>
                  <div className={styles.numChip}>08</div>
                  Contact us
                </h3>
                <p className={styles.bodyP}>
                  Questions about this policy or your data? Reach our Data
                  Protection Officer:
                </p>
                <ul className={styles.bulletList}>
                  <li className={styles.bulletItem}>
                    <strong>Email</strong> —{" "}
                    <a
                      href="mailto:privacy@grantfinder.in"
                      className={styles.inlineLink}
                    >
                      privacy@grantfinder.in
                    </a>
                  </li>
                  <li className={styles.bulletItem}>
                    <strong>Post</strong> — Data Protection Officer, GrantFinder
                    Technologies Pvt. Ltd., 4th Floor, Prestige Atlanta, 80 Feet
                    Road, Koramangala, Bengaluru — 560034, India
                  </li>
                  <li className={styles.bulletItem}>
                    <strong>Grievance Officer (IT Rules, 2021)</strong> — Ms.
                    Priya Iyer,{" "}
                    <a
                      href="mailto:grievance@grantfinder.in"
                      className={styles.inlineLink}
                    >
                      grievance@grantfinder.in
                    </a>
                    , response within 15 days.
                  </li>
                </ul>
              </section>

              <footer className={styles.docFooter}>
                <p className={styles.footerText}>
                  Effective <span className={styles.dateBold}>10 May 2026</span>{" "}
                  · supersedes v3.1 (Jan 2026)
                </p>
                <button
                  onClick={() => handleFooterSwitch("terms")}
                  className={styles.footerLink}
                >
                  Read the Terms of Service <ArrowRightIcon />
                </button>
              </footer>
            </div>

            {/* TERMS OF SERVICE DOC */}
            <div
              id="terms-doc"
              className={activeTab === "terms" ? "" : styles.isHidden}
            >
              <div className={styles.introBlock}>
                <h2 className={styles.h2}>
                  Terms of <em className={styles.italicAccent}>Service</em>
                </h2>
                <p className={styles.introP}>
                  These terms govern your access to and use of GrantFinder — the
                  website at grantfinder.in, the web application, mobile apps,
                  APIs, and any related services (together, the "Service"). The
                  Service is operated by GrantFinder Technologies Pvt. Ltd.,
                  incorporated in Bengaluru, India. Please read these terms
                  carefully — they form a binding contract between you and
                  GrantFinder.
                </p>
              </div>

              <div className={styles.callout}>
                <div className={styles.calloutIcon}>
                  <InfoIcon />
                </div>
                <div>
                  <h3 className={styles.calloutTitle}>Heads-up</h3>
                  <p className={styles.calloutBody}>
                    GrantFinder is a discovery and application-management tool.
                    We are not a funder, do not award grants, and do not
                    guarantee any outcome of an application. Funders make their
                    own decisions on their own timelines.
                  </p>
                </div>
              </div>

              <section>
                <h3 id="t-1" className={styles.h3}>
                  <div className={styles.numChip}>01</div>
                  Acceptance of terms
                </h3>
                <p className={styles.bodyP}>
                  By creating an account, accessing the Service, or clicking "I
                  agree", you confirm that you have read, understood, and agreed
                  to be bound by these terms and our Privacy Policy. If you are
                  using GrantFinder on behalf of an organisation, you represent
                  that you have authority to bind that organisation. You must be
                  at least 18 years old to use the Service.
                </p>
              </section>

              <section>
                <h3 id="t-2" className={styles.h3}>
                  <div className={styles.numChip}>02</div>
                  The service
                </h3>
                <p className={styles.bodyP}>
                  GrantFinder helps non-profits and social enterprises discover
                  grant opportunities, track deadlines, and manage applications.
                  We:
                </p>
                <ul className={styles.bulletList}>
                  <li className={styles.bulletItem}>
                    aggregate publicly available grant information from funder
                    websites and public registries;
                  </li>
                  <li className={styles.bulletItem}>
                    match opportunities to your profile based on rules you
                    control;
                  </li>
                  <li className={styles.bulletItem}>
                    provide tools to draft, save and submit applications where
                    the funder permits programmatic submission.
                  </li>
                </ul>
                <p className={styles.bodyP}>
                  The Service is provided on an "as available" basis. We may
                  add, modify, or discontinue features at our discretion. For
                  material changes that reduce functionality, we'll give you at
                  least 30 days' notice by email.
                </p>
              </section>

              <section>
                <h3 id="t-3" className={styles.h3}>
                  <div className={styles.numChip}>03</div>
                  Your account
                </h3>
                <ul className={styles.bulletList}>
                  <li className={styles.bulletItem}>
                    You must provide accurate registration information and keep
                    it up to date.
                  </li>
                  <li className={styles.bulletItem}>
                    You are responsible for maintaining the confidentiality of
                    your password and for all activity under your account.
                  </li>
                  <li className={styles.bulletItem}>
                    Notify us immediately of any unauthorised access at{" "}
                    <a
                      href="mailto:security@grantfinder.in"
                      className={styles.inlineLink}
                    >
                      security@grantfinder.in
                    </a>
                    .
                  </li>
                  <li className={styles.bulletItem}>
                    You may not share your account, transfer it, or use a single
                    account across multiple organisations without our written
                    consent.
                  </li>
                  <li className={styles.bulletItem}>
                    We may suspend or terminate accounts that violate these
                    terms, with notice where reasonably possible.
                  </li>
                </ul>
              </section>

              <section>
                <h3 id="t-4" className={styles.h3}>
                  <div className={styles.numChip}>04</div>
                  Acceptable use
                </h3>
                <p className={styles.bodyP}>You agree not to:</p>
                <ul className={styles.bulletList}>
                  <li className={styles.bulletItem}>
                    scrape, crawl, or copy the grant database in bulk by any
                    means other than the official API;
                  </li>
                  <li className={styles.bulletItem}>
                    resell, sublicense, or redistribute grant data without
                    written permission;
                  </li>
                  <li className={styles.bulletItem}>
                    upload viruses, malware, or content that infringes
                    third-party rights;
                  </li>
                  <li className={styles.bulletItem}>
                    impersonate another organisation or misrepresent your
                    eligibility for a grant;
                  </li>
                  <li className={styles.bulletItem}>
                    interfere with or circumvent rate limits, authentication, or
                    other security features;
                  </li>
                  <li className={styles.bulletItem}>
                    use the Service to send spam, phishing, or unsolicited
                    commercial messages;
                  </li>
                  <li className={styles.bulletItem}>
                    use the Service for activities that violate Indian law or
                    the laws of your jurisdiction.
                  </li>
                </ul>
              </section>

              <section>
                <h3 id="t-5" className={styles.h3}>
                  <div className={styles.numChip}>05</div>
                  Plans & payment
                </h3>
                <p className={styles.bodyP}>
                  GrantFinder offers a free Basic plan and paid Pro and
                  Enterprise plans. Pricing is shown in INR on the Pricing page
                  and is exclusive of GST.
                </p>
                <ul className={styles.bulletList}>
                  <li className={styles.bulletItem}>
                    <strong>Billing</strong> — paid plans are billed monthly or
                    annually in advance via Razorpay. Annual plans renew
                    automatically unless cancelled at least 7 days before
                    renewal.
                  </li>
                  <li className={styles.bulletItem}>
                    <strong>Refunds</strong> — we offer a 14-day refund window
                    for first-time annual subscriptions. Monthly plans are
                    non-refundable for the current cycle.
                  </li>
                  <li className={styles.bulletItem}>
                    <strong>Failed payments</strong> — we'll retry up to three
                    times over seven days; after that, the account is downgraded
                    to Basic.
                  </li>
                  <li className={styles.bulletItem}>
                    <strong>Taxes</strong> — you are responsible for any taxes,
                    duties, or withholdings outside India.
                  </li>
                  <li className={styles.bulletItem}>
                    <strong>Free credits</strong> — non-profit verification
                    unlocks a 50% Pro discount permanently. Apply via Settings →
                    Plan.
                  </li>
                </ul>
              </section>

              <section>
                <h3 id="t-6" className={styles.h3}>
                  <div className={styles.numChip}>06</div>
                  Intellectual property
                </h3>
                <p className={styles.bodyP}>
                  <strong>Our IP.</strong> The Service — including software,
                  design, logos, branding, written guides and proprietary
                  scoring models — is owned by GrantFinder and protected by
                  Indian and international IP laws. Nothing in these terms
                  transfers ownership to you. We grant you a limited,
                  non-exclusive, non-transferable, revocable licence to use the
                  Service for its intended purpose.
                </p>
                <p className={styles.bodyP}>
                  <strong>Your content.</strong> You retain all rights to
                  content you upload — application drafts, attachments,
                  organisation profile, etc. ("Your Content"). You grant us a
                  worldwide, royalty-free licence to host, display, and process
                  Your Content solely to operate and improve the Service. We
                  will never sell or sublicense Your Content for advertising.
                </p>
                <p className={styles.bodyP}>
                  <strong>Feedback.</strong> If you send us suggestions or
                  feedback, you grant us a perpetual, irrevocable licence to use
                  them without compensation.
                </p>
              </section>

              <section>
                <h3 id="t-7" className={styles.h3}>
                  <div className={styles.numChip}>07</div>
                  Third-party content
                </h3>
                <p className={styles.bodyP}>
                  The Service surfaces grant information published by
                  third-party funders and public registries. We make reasonable
                  efforts to keep this information accurate and current, but we
                  do not guarantee:
                </p>
                <ul className={styles.bulletList}>
                  <li className={styles.bulletItem}>
                    that grant details (deadline, eligibility, award size) are
                    free from errors;
                  </li>
                  <li className={styles.bulletItem}>
                    that a funder will accept your application or honour their
                    published terms;
                  </li>
                  <li className={styles.bulletItem}>
                    that a third-party website you link to from GrantFinder is
                    safe or accurate.
                  </li>
                </ul>
                <p className={styles.bodyP}>
                  Always verify critical details on the funder's official
                  channel before applying.
                </p>
              </section>

              <section>
                <h3 id="t-8" className={styles.h3}>
                  <div className={styles.numChip}>08</div>
                  Disclaimers
                </h3>
                <p className={styles.bodyP}>
                  The Service is provided "as is" and "as available" without
                  warranties of any kind, whether express, implied, or
                  statutory, including warranties of merchantability, fitness
                  for a particular purpose, accuracy of grant data, or
                  non-infringement. We do not warrant that the Service will be
                  uninterrupted, error-free, secure, or that defects will be
                  corrected. Your use of the Service is at your sole risk.
                </p>
              </section>

              <section>
                <h3 id="t-9" className={styles.h3}>
                  <div className={styles.numChip}>09</div>
                  Liability & indemnity
                </h3>
                <p className={styles.bodyP}>
                  <strong>Limitation of liability.</strong> To the maximum
                  extent permitted by law, GrantFinder's aggregate liability
                  arising out of or in connection with the Service will not
                  exceed the greater of (a) ₹10,000 or (b) the amount you paid
                  us in the 12 months preceding the claim. We will not be liable
                  for indirect, incidental, special, consequential, or punitive
                  damages, including lost profits, lost grants, lost
                  opportunities, or loss of data.
                </p>
                <p className={styles.bodyP}>
                  <strong>Indemnity.</strong> You agree to indemnify
                  GrantFinder, its officers, employees, and contractors against
                  any claims, damages, or expenses arising from (i) your breach
                  of these terms, (ii) Your Content, or (iii) your violation of
                  any third party's rights or applicable law.
                </p>
              </section>

              <section>
                <h3 id="t-10" className={styles.h3}>
                  <div className={styles.numChip}>10</div>
                  Governing law
                </h3>
                <p className={styles.bodyP}>
                  These terms are governed by the laws of India. Any dispute
                  arising from or relating to these terms or the Service will be
                  resolved exclusively by the courts of Bengaluru, Karnataka,
                  subject to the parties first attempting good-faith resolution
                  within 30 days of written notice.
                </p>
                <p className={styles.bodyP}>
                  If any provision of these terms is held unenforceable, the
                  remaining provisions remain in full force. Our failure to
                  enforce any right is not a waiver of that right. These terms,
                  together with the Privacy Policy and any plan-specific
                  addenda, are the entire agreement between you and GrantFinder
                  regarding the Service.
                </p>
              </section>

              <footer className={styles.docFooter}>
                <p className={styles.footerText}>
                  Effective <span className={styles.dateBold}>10 May 2026</span>{" "}
                  · supersedes v2.8 (Nov 2025)
                </p>
                <button
                  onClick={() => handleFooterSwitch("privacy")}
                  className={styles.footerLink}
                >
                  Read the Privacy Policy <ArrowRightIcon />
                </button>
              </footer>
            </div>
          </article>
        </div>
      </div>
    </SiteShell>
  );
}
