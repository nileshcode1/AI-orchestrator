import { useEffect, useState } from "react";
import SiteShell from "../../components/SiteShell";
import styles from "./styles.module.css";
import Link from "next/link";
import { useRouter } from "next/router";
import { apiFetch } from "../../lib/api";

const PLAN_DATA = {
  free: {
    label: "Free",
    price: "0",
    period: "/forever",
    cta: "Upgrade to Pro",
    nudge:
      "Save 17% on Pro — pay annually at $29/mo (regular $39/mo). Cancel anytime; downgrades preserve your saved grants.",
    cardClass: "",
  },
  pro: {
    label: "Pro",
    price: "29",
    period: "/month · billed annually",
    cta: "Manage subscription",
    nudge:
      "Renews on 12 Mar 2027 for $348. Switch to monthly anytime — pro-rated to the day.",
    cardClass: styles.planCardPro,
  },
  premium: {
    label: "Premium",
    price: "79",
    period: "/month · billed annually",
    cta: "Manage subscription",
    nudge:
      "AI quota: unlimited with your own OpenAI API key, or 200 included analyses/month. Renews on 12 Mar 2027.",
    cardClass: styles.planCardPremium,
  },
};

const FEATURES_BY_PLAN = {
  free: [],
  pro: [
    "db",
    "search",
    "bookmark",
    "match",
    "alerts",
    "deadline",
    "upcoming",
    "filters",
  ],
  premium: [
    "db",
    "search",
    "bookmark",
    "match",
    "alerts",
    "deadline",
    "upcoming",
    "filters",
    "realtime",
    "ai",
    "paste",
    "priority",
  ],
};

const ALL_FEATURES = [
  {
    key: "db",
    label: "Full database access",
    hint: "12,840+ grants across 86 funders",
  },
  {
    key: "search",
    label: "Unlimited search",
    hint: "Search + advanced filters with no cap",
  },
  {
    key: "bookmark",
    label: "Unlimited bookmarks",
    hint: "Organise grants into folders & watchlists",
  },
  {
    key: "match",
    label: "Matching system",
    hint: "Grants ranked by fit to your profile",
  },
  {
    key: "alerts",
    label: "Email funding alerts",
    hint: "Weekly digest by category & region",
  },
  {
    key: "deadline",
    label: "Deadline reminders",
    hint: "Get pinged 7d, 3d & 1d before close",
  },
  {
    key: "upcoming",
    label: "Upcoming deadlines view",
    hint: "Calendar of every saved grant's deadline",
  },
  {
    key: "filters",
    label: "Advanced filters",
    hint: "Award range, stage, FCRA, multi-region",
  },
  {
    key: "realtime",
    label: "Real-time notifications",
    hint: "Push + in-app the moment a grant opens",
  },
  {
    key: "ai",
    label: "AI grant analysis",
    hint: "Fit score, opportunity strength, risk summary",
  },
  {
    key: "paste",
    label: "Paste-a-grant analysis",
    hint: "Drop any grant text ? instant AI breakdown",
  },
  {
    key: "priority",
    label: "Priority support",
    hint: "Email replies within 4 hours",
  },
];

const SVGIcons = {
  logout: (
    <svg
      viewBox="0 0 24 24"
      width="14"
      height="14"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"></path>
      <polyline points="16 17 21 12 16 7"></polyline>
      <line x1="21" y1="12" x2="9" y2="12"></line>
    </svg>
  ),
  arrowRight: (
    <svg
      viewBox="0 0 24 24"
      width="12"
      height="12"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <line x1="5" y1="12" x2="19" y2="12"></line>
      <polyline points="12 5 19 12 12 19"></polyline>
    </svg>
  ),
  grid: (
    <svg
      viewBox="0 0 24 24"
      width="15"
      height="15"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <rect x="3" y="3" width="7" height="7"></rect>
      <rect x="14" y="3" width="7" height="7"></rect>
      <rect x="14" y="14" width="7" height="7"></rect>
      <rect x="3" y="14" width="7" height="7"></rect>
    </svg>
  ),
  chart: (
    <svg
      viewBox="0 0 24 24"
      width="15"
      height="15"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <polyline points="22 12 18 12 15 21 9 3 6 12 2 12"></polyline>
    </svg>
  ),
  checkCircle: (
    <svg
      viewBox="0 0 24 24"
      width="15"
      height="15"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path>
      <polyline points="22 4 12 14.01 9 11.01"></polyline>
    </svg>
  ),
  clock: (
    <svg
      viewBox="0 0 24 24"
      width="15"
      height="15"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <circle cx="12" cy="12" r="10"></circle>
      <polyline points="12 6 12 12 16 14"></polyline>
    </svg>
  ),
  star: (
    <svg viewBox="0 0 24 24" width="12" height="12" fill="currentColor">
      <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
    </svg>
  ),
  shield: (
    <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor">
      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
    </svg>
  ),
  user: (
    <svg
      viewBox="0 0 24 24"
      width="17"
      height="17"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path>
      <circle cx="12" cy="7" r="4"></circle>
    </svg>
  ),
  bookmark: (
    <svg
      viewBox="0 0 24 24"
      width="17"
      height="17"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"></path>
    </svg>
  ),
  bell: (
    <svg
      viewBox="0 0 24 24"
      width="17"
      height="17"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"></path>
      <path d="M13.73 21a2 2 0 0 1-3.46 0"></path>
    </svg>
  ),
  creditCard: (
    <svg
      viewBox="0 0 24 24"
      width="17"
      height="17"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <rect x="1" y="4" width="22" height="16" rx="2" ry="2"></rect>
      <line x1="1" y1="10" x2="23" y2="10"></line>
    </svg>
  ),
  search: (
    <svg
      viewBox="0 0 24 24"
      width="13"
      height="13"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <circle cx="11" cy="11" r="8"></circle>
      <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
    </svg>
  ),
  folder: (
    <svg
      viewBox="0 0 24 24"
      width="13"
      height="13"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"></path>
    </svg>
  ),
  zap: (
    <svg
      viewBox="0 0 24 24"
      width="13"
      height="13"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"></polygon>
    </svg>
  ),
  check: (
    <svg
      viewBox="0 0 24 24"
      width="11"
      height="11"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <polyline points="20 6 9 17 4 12"></polyline>
    </svg>
  ),
  lock: (
    <svg
      viewBox="0 0 24 24"
      width="11"
      height="11"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect>
      <path d="M7 11V7a5 5 0 0 1 10 0v4"></path>
    </svg>
  ),
};

export default function Account() {
  const router = useRouter();
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activePlan, setActivePlan] = useState("free");

  useEffect(() => {
    async function loadUser() {
      const token = window.localStorage.getItem("aga_token");
      if (!token) {
        router.push("/login-signup?mode=login");
        return;
      }

      const response = await apiFetch("/auth/me", {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (response.ok) {
        const userData = response.data.user;
        setUser(userData);
        const plan = (userData.subscription_status || "free").toLowerCase();
        setActivePlan(plan);
        if (plan && plan !== "free") {
          window.localStorage.setItem("aga_plan", plan);
        }
      } else {
        router.push("/login-signup?mode=login");
      }
      setLoading(false);
    }

    if (typeof window !== "undefined") {
      loadUser();
    }
  }, [router]);

  if (loading) {
    return (
      <SiteShell hideNav>
        <div style={{ padding: "40px", textAlign: "center" }}>
          Loading account...
        </div>
      </SiteShell>
    );
  }

  if (!user) {
    return (
      <SiteShell hideNav>
        <div style={{ padding: "40px", textAlign: "center" }}>
          Unable to load account.
        </div>
      </SiteShell>
    );
  }

  const displayUser = {
    name: user.name || "User",
    email: user.email,
    initial: (user.name || "U").charAt(0).toUpperCase(),
    memberSince: user.created_at
      ? new Date(user.created_at).toLocaleDateString("en-GB", {
          day: "2-digit",
          month: "short",
          year: "numeric",
        })
      : "Date unknown",
    organisation: "Organization",
    location: "Location",
    twoFactorEnabled: false,
  };

  const getUsageData = () => {
    if (activePlan === "free") {
      return {
        browsed: { used: 3, limit: 5 },
        searched: { used: 18, limit: 25 },
        bookmarks: { used: 3, limit: 5 },
        matches: null,
      };
    } else {
      return {
        browsed: { used: 184, limit: null },
        searched: { used: 642, limit: null },
        bookmarks: { used: 47, limit: null },
        matches: { used: 14, limit: null },
      };
    }
  };

  const activity = [
    {
      type: "save",
      title: "Saved Climate Champions Fund",
      sub: "Tata Trusts · ?50 L · 4 days left",
      timestamp: "2h ago",
    },
    {
      type: "search",
      title: 'Searched "coastal resilience"',
      sub: "12 results · India · Climate",
      timestamp: "Yesterday",
    },
    {
      type: "account",
      title: "Account created",
      sub: "Welcome to GrantFinder, Nilesh!",
      timestamp: "12 Mar",
    },
  ];

  const planData = PLAN_DATA[activePlan];
  const featuresEnabled = FEATURES_BY_PLAN[activePlan];
  const usage = getUsageData();

  const getShortcutSub = (key) => {
    if (key === "bookmark") {
      if (activePlan === "free") return "3 of 5 used";
      if (activePlan === "pro") return "47 saved · unlimited";
      return "89 saved · unlimited";
    }
    if (key === "alerts") {
      if (activePlan === "free") return "Email digest off · upgrade to enable";
      if (activePlan === "pro") return "Weekly digest on · 12 categories";
      return "Real-time on · 8 active filters";
    }
    if (key === "billing") {
      if (activePlan === "free") return "No payment method on file";
      return "Visa •• 4242 · next charge 12 Mar 2027";
    }
  };

  function logout() {
    window.localStorage.removeItem("aga_token");
    window.dispatchEvent(new Event("aga-auth-changed"));
    router.push("/login-signup");
  }

  const renderUsageRow = (label, icon, usageKey) => {
    const data = usage[usageKey];
    let content;
    let isDisabled = false;

    if (data === null) {
      isDisabled = true;
      content = (
        <div className={`${styles.usageRow} ${styles.disabled}`}>
          <div className={styles.usageTop}>
            <div className={styles.usageLabel}>
              <div className={styles.usageMiniIcon}>{SVGIcons[icon]}</div>
              {label}
            </div>
            <div className={styles.usageValue}>Pro feature</div>
          </div>
          <div className={styles.usageBarBg}>
            <div className={styles.usageBarFill} style={{ width: "0%" }}></div>
          </div>
        </div>
      );
    } else if (data.limit === null) {
      content = (
        <div className={styles.usageRow}>
          <div className={styles.usageTop}>
            <div className={styles.usageLabel}>
              <div className={styles.usageMiniIcon}>{SVGIcons[icon]}</div>
              {label}
            </div>
            <div className={styles.usageValue}>
              <span className={styles.italic}>8</span> <b>{data.used}</b> used ·
              unlimited
            </div>
          </div>
          <div className={styles.usageBarBg}>
            <div className={`${styles.usageBarFill} ${styles.unlim}`}></div>
          </div>
        </div>
      );
    } else {
      const pct = (data.used / data.limit) * 100;
      const isWarn = pct >= 80;
      content = (
        <div className={styles.usageRow}>
          <div className={styles.usageTop}>
            <div className={styles.usageLabel}>
              <div className={styles.usageMiniIcon}>{SVGIcons[icon]}</div>
              {label}
            </div>
            <div className={styles.usageValue}>
              <b>{data.used}</b> / {data.limit}
            </div>
          </div>
          <div className={styles.usageBarBg}>
            <div
              className={`${styles.usageBarFill} ${isWarn ? styles.warn : ""}`}
              style={{ width: `${pct}%` }}
            ></div>
          </div>
        </div>
      );
    }

    return content;
  };

  return (
    <SiteShell hideNav>
      <div className={styles.pageContainer}>
        <main className={styles.page}>
          <header className={styles.hero}>
            <div>
              <div className={styles.eyebrow}>
                <div className={styles.eyebrowDot}></div>
                ACCOUNT
              </div>
              <h1 className={styles.h1}>
                Your <span className={styles.italic}>GrantFinder</span> account
              </h1>
              <p className={styles.lede}>
                Manage your profile, subscription, saved grants and notification
                preferences. Upgrade anytime — your data stays with you.
              </p>
            </div>
            <button className={styles.signOutBtn} onClick={logout}>
              {SVGIcons.logout} Sign out
            </button>
          </header>

          <div className={styles.grid}>
            <div className={styles.col}>
              {/* Profile Card */}
              <section className={styles.card}>
                <div className={styles.cardHead}>
                  <div className={styles.cardTitleRow}>
                    <div className={styles.cardIconTile}>{SVGIcons.user}</div>
                    <div>
                      <h2 className={styles.cardTitleText}>Profile</h2>
                      <p className={styles.cardSubText}>
                        Personal info linked to this account
                      </p>
                    </div>
                  </div>
                  <a className={styles.cardAction}>
                    Edit {SVGIcons.arrowRight}
                  </a>
                </div>
                <div className={styles.cardBody}>
                  <div className={styles.profileTop}>
                    <div className={styles.avatar}>{displayUser.initial}</div>
                    <div>
                      <h3 className={styles.profileName}>{displayUser.name}</h3>
                      <p className={styles.profileEmail}>{displayUser.email}</p>
                    </div>
                  </div>
                  <div className={styles.metaGrid}>
                    <div className={styles.metaCell}>
                      <span className={styles.metaLabel}>MEMBER SINCE</span>
                      <span className={styles.metaValue}>
                        {displayUser.memberSince}
                      </span>
                    </div>
                    <div className={styles.metaCell}>
                      <span className={styles.metaLabel}>ORGANISATION</span>
                      <span className={styles.metaValue}>
                        {displayUser.organisation}
                      </span>
                    </div>
                    <div className={styles.metaCell}>
                      <span className={styles.metaLabel}>2FA</span>
                      <span
                        className={`${styles.metaValue} ${displayUser.twoFactorEnabled ? styles.metaValueSuccess : ""}`}
                      >
                        {displayUser.twoFactorEnabled ? "Enabled" : "Disabled"}
                      </span>
                    </div>
                    <div className={styles.metaCell}>
                      <span className={styles.metaLabel}>LOCATION</span>
                      <span className={styles.metaValue}>
                        {displayUser.location}
                      </span>
                    </div>
                  </div>
                </div>
              </section>

              {/* Plan Card */}
              <section className={`${styles.card} ${planData.cardClass}`}>
                <div className={styles.cardBody}>
                  <div
                    className={`${styles.planBadge} ${
                      activePlan === "free"
                        ? styles.planBadgeFree
                        : activePlan === "pro"
                          ? styles.planBadgePro
                          : styles.planBadgePremium
                    }`}
                  >
                    {activePlan === "premium" && (
                      <span style={{ marginRight: 4, display: "flex" }}>
                        {SVGIcons.star}
                      </span>
                    )}
                    {planData.label}
                  </div>
                  <div className={styles.planPriceRow}>
                    <span className={styles.pricePrefix}>$</span>
                    <span className={styles.priceNumber}>{planData.price}</span>
                    <span className={styles.priceSuffix}>
                      {planData.period}
                    </span>
                  </div>
                  <p className={styles.planTagline}>
                    {activePlan === "free"
                      ? "Basic tools to discover grants."
                      : activePlan === "pro"
                        ? "Advanced tools and tracking for professionals."
                        : "AI matching and dedicated support for large teams."}
                  </p>

                  <div className={styles.planActions}>
                    <button className={styles.btnPrimary}>
                      {planData.cta}
                    </button>
                    <button className={styles.btnGhost}>View all plans</button>
                  </div>

                  <div className={styles.planNudge}>
                    <div className={styles.planNudgeIcon}>
                      {SVGIcons.shield}
                    </div>
                    <p
                      className={styles.planNudgeText}
                      dangerouslySetInnerHTML={{
                        __html: planData.nudge.replace(
                          /\b(\$\d+\/mo|\$348)\b/g,
                          "<b>$1</b>",
                        ),
                      }}
                    ></p>
                  </div>
                </div>
              </section>

              {/* Shortcuts */}
              <section className={styles.card}>
                <div className={styles.cardHead}>
                  <div className={styles.cardTitleRow}>
                    <div className={styles.cardIconTile}>{SVGIcons.grid}</div>
                    <div>
                      <h2 className={styles.cardTitleText}>Quick shortcuts</h2>
                      <p className={styles.cardSubText}>
                        Jump to common actions
                      </p>
                    </div>
                  </div>
                </div>
                <div className={styles.cardBody}>
                  <div className={styles.shortcutGrid}>
                    <a className={styles.shortcutTile}>
                      <div className={styles.shortcutIcon}>{SVGIcons.user}</div>
                      <div className={styles.shortcutContent}>
                        <h4 className={styles.shortcutTitle}>
                          Profile & security
                        </h4>
                        <p className={styles.shortcutSub}>
                          Password, 2FA, sessions
                        </p>
                      </div>
                      <div className={styles.shortcutArrow}>
                        {SVGIcons.arrowRight}
                      </div>
                    </a>
                    <a className={styles.shortcutTile}>
                      <div className={styles.shortcutIcon}>
                        {SVGIcons.bookmark}
                      </div>
                      <div className={styles.shortcutContent}>
                        <h4 className={styles.shortcutTitle}>Saved grants</h4>
                        <p className={styles.shortcutSub}>
                          {getShortcutSub("bookmark")}
                        </p>
                      </div>
                      <div className={styles.shortcutArrow}>
                        {SVGIcons.arrowRight}
                      </div>
                    </a>
                    <a className={styles.shortcutTile}>
                      <div className={styles.shortcutIcon}>{SVGIcons.bell}</div>
                      <div className={styles.shortcutContent}>
                        <h4 className={styles.shortcutTitle}>
                          Notifications & alerts
                        </h4>
                        <p className={styles.shortcutSub}>
                          {getShortcutSub("alerts")}
                        </p>
                      </div>
                      {activePlan === "free" ? (
                        <span className={styles.proBadge}>PRO</span>
                      ) : (
                        <div className={styles.shortcutArrow}>
                          {SVGIcons.arrowRight}
                        </div>
                      )}
                    </a>
                    <a className={styles.shortcutTile}>
                      <div className={styles.shortcutIcon}>
                        {SVGIcons.creditCard}
                      </div>
                      <div className={styles.shortcutContent}>
                        <h4 className={styles.shortcutTitle}>
                          Billing & invoices
                        </h4>
                        <p className={styles.shortcutSub}>
                          {getShortcutSub("billing")}
                        </p>
                      </div>
                      <div className={styles.shortcutArrow}>
                        {SVGIcons.arrowRight}
                      </div>
                    </a>
                  </div>
                </div>
              </section>
            </div>

            <div className={styles.col}>
              {/* Usage */}
              <section className={styles.card}>
                <div className={styles.cardHead}>
                  <div className={styles.cardTitleRow}>
                    <div className={styles.cardIconTile}>{SVGIcons.chart}</div>
                    <div>
                      <h2 className={styles.cardTitleText}>Usage this month</h2>
                      <p className={styles.cardSubText}>
                        Resets on the 1st · all limits apply to your current
                        plan
                      </p>
                    </div>
                  </div>
                  <a className={styles.cardAction}>
                    View history {SVGIcons.arrowRight}
                  </a>
                </div>
                <div className={styles.cardBody}>
                  <div className={styles.usageGrid}>
                    {renderUsageRow("Grants browsed", "search", "browsed")}
                    {renderUsageRow("Searches", "search", "searched")}
                    {renderUsageRow("Bookmarks", "folder", "bookmarks")}
                    {renderUsageRow("Matches generated", "zap", "matches")}
                  </div>
                </div>
              </section>

              {/* Feature Matrix */}
              <section className={styles.card}>
                <div className={styles.cardHead}>
                  <div className={styles.cardTitleRow}>
                    <div className={styles.cardIconTile}>
                      {SVGIcons.checkCircle}
                    </div>
                    <div>
                      <h2 className={styles.cardTitleText}>Feature access</h2>
                      <p className={styles.cardSubText}>
                        {featuresEnabled.length} features unlocked ·{" "}
                        {ALL_FEATURES.length - featuresEnabled.length} available
                        on higher tiers
                      </p>
                    </div>
                  </div>
                </div>
                <div className={styles.cardBody}>
                  <div className={styles.featureMatrix}>
                    {ALL_FEATURES.map((feat) => {
                      const isOn = featuresEnabled.includes(feat.key);
                      return (
                        <div
                          key={feat.key}
                          className={`${styles.feat} ${!isOn ? styles.isOff : ""}`}
                        >
                          <div className={styles.featLeft}>
                            <div className={styles.featIcon}>
                              {feat.key === "db"
                                ? SVGIcons.folder
                                : feat.key === "match"
                                  ? SVGIcons.zap
                                  : SVGIcons.checkCircle}{" "}
                              {/* Using generic checkCircle for others */}
                            </div>
                            <div className={styles.featTexts}>
                              <span className={styles.featName}>
                                {feat.label}
                              </span>
                              <span className={styles.featHint}>
                                {feat.hint}
                              </span>
                            </div>
                          </div>
                          <div
                            className={`${styles.featPill} ${isOn ? styles.stOn : styles.stLock}`}
                          >
                            {isOn ? SVGIcons.check : SVGIcons.lock}
                            {isOn ? "Enabled" : "Upgrade"}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </section>

              {/* AI Panel */}
              {activePlan === "premium" && (
                <section className={styles.aiPanel}>
                  <div className={styles.aiBadge}>
                    <svg
                      viewBox="0 0 24 24"
                      width="11"
                      height="11"
                      fill="currentColor"
                    >
                      <circle cx="12" cy="12" r="12" />
                    </svg>
                    OpenAI · Premium add-on
                  </div>
                  <h3>
                    Analyse any grant in{" "}
                    <span className={styles.italic}>one paste.</span>
                  </h3>
                  <p className={styles.aiSub}>
                    Drop a grant URL or description. Our AI returns funding
                    potential, fit score, opportunity strength, and a
                    risk/priority summary in 15 seconds.
                  </p>

                  <div className={styles.aiStats}>
                    <div className={styles.aiStatCell}>
                      <span className={styles.aiStatNum}>142</span>
                      <span className={styles.aiStatLabel}>Analyses run</span>
                    </div>
                    <div className={styles.aiStatCell}>
                      <span className={styles.aiStatNum}>87%</span>
                      <span className={styles.aiStatLabel}>Avg fit score</span>
                    </div>
                    <div className={styles.aiStatCell}>
                      <span className={styles.aiStatNum}>8</span>
                      <span className={styles.aiStatLabel}>Monthly quota</span>
                    </div>
                  </div>

                  <button className={styles.aiCta}>
                    Analyse a grant {SVGIcons.arrowRight}
                  </button>
                </section>
              )}

              {/* Recent Activity */}
              <section className={styles.card}>
                <div className={styles.cardHead}>
                  <div className={styles.cardTitleRow}>
                    <div className={styles.cardIconTile}>{SVGIcons.clock}</div>
                    <div>
                      <h2 className={styles.cardTitleText}>Recent activity</h2>
                      <p className={styles.cardSubText}>Your latest actions</p>
                    </div>
                  </div>
                  <a className={styles.cardAction}>
                    See all {SVGIcons.arrowRight}
                  </a>
                </div>
                <div className={styles.cardBody}>
                  <div className={styles.actList}>
                    {activity.map((act, i) => (
                      <div key={i} className={styles.actRow}>
                        <div
                          className={`${styles.actIcon} ${act.type === "save" || act.type === "search" ? styles.blue : act.type === "account" ? styles.green : styles.amber}`}
                        >
                          {act.type === "save"
                            ? SVGIcons.bookmark
                            : act.type === "search"
                              ? SVGIcons.search
                              : SVGIcons.user}
                        </div>
                        <div className={styles.actBody}>
                          <h4
                            className={styles.actTitle}
                            dangerouslySetInnerHTML={{ __html: act.title }}
                          ></h4>
                          <p className={styles.actSub}>{act.sub}</p>
                        </div>
                        <div className={styles.actTime}>{act.timestamp}</div>
                      </div>
                    ))}
                  </div>
                </div>
              </section>
            </div>
          </div>
        </main>
      </div>
    </SiteShell>
  );
}
