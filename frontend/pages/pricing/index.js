import { useCallback } from "react";
import SiteShell from "../../components/SiteShell";
import styles from "./styles.module.css";
import { API_URL } from "../../lib/api";

async function loadRazorpay() {
  if (typeof window === "undefined") return false;
  if (window.Razorpay) return true;
  return new Promise((resolve) => {
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export default function Pricing() {
  const token =
    typeof window !== "undefined"
      ? window.localStorage.getItem("aga_token")
      : null;

  const startFree = useCallback(async () => {
    if (!token) {
      window.location.href = "/login-signup?mode=login";
      return;
    }

    const response = await fetch(`${API_URL}/payments/activate-free`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
    });

    if (response.ok) {
      window.dispatchEvent(new Event("aga-auth-changed"));
      window.location.href = "/account";
      return;
    }

    alert("Could not activate free plan.");
  }, [token]);

  const startCheckout = useCallback(
    async (plan) => {
      if (!token) {
        window.location.href = "/login-signup?mode=login";
        return;
      }

      const loaded = await loadRazorpay();
      if (!loaded) {
        alert("Could not load Razorpay.");
        return;
      }

      const response = await fetch(`${API_URL}/payments/order`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ plan }),
      });

      if (!response.ok) {
        const err = await response.json().catch(() => ({}));
        alert(err?.error || "Could not create order");
        return;
      }

      const { key_id, order, customer } = await response.json();
      const options = {
        key: key_id,
        amount: order.amount,
        currency: order.currency,
        name: "American Grant Association",
        description: `Subscription - ${plan}`,
        order_id: order.id,
        prefill: {
          name: customer?.name || "",
          email: customer?.email || "",
        },
        notes: { plan },
        handler: async function (razorpayResponse) {
          const verification = await fetch(`${API_URL}/payments/verify`, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({ plan, ...razorpayResponse }),
          });

          if (!verification.ok) {
            const err = await verification.json().catch(() => ({}));
            alert(err?.error || "Payment verification failed");
            return;
          }

          window.dispatchEvent(new Event("aga-auth-changed"));
          window.location.href = "/account";
        },
      };

      const razorpay = new window.Razorpay(options);
      razorpay.open();
    },
    [token],
  );

  const plans = [
    {
      key: "free",
      name: "Free",
      tag: "Starter",
      price: 0,
      cadence: "/forever",
      description:
        "For users who want to browse a handful of grants before upgrading.",
      cta: "Start free",
      onClick: startFree,
      featured: false,
      features: [
        "Browse up to 5 grants per month",
        "Search up to 25 grants per month",
        "Basic search and filters",
        "Save/bookmark up to 5 grants",
        "No matching system",
        "No email alerts",
        "No deadline reminders",
        "No real-time notifications",
        "No AI grant potential feature",
      ],
    },
    {
      key: "pro",
      name: "Pro",
      tag: "Most popular",
      price: 29,
      alternatePrice: 39,
      cadence: "/month",
      description:
        "For serious users who need full grant access, matching, and alerts.",
      cta: "Choose Pro",
      onClick: () => startCheckout("pro"),
      featured: true,
      features: [
        "Full grant database access",
        "Unlimited search",
        "Unlimited bookmark/save",
        "Matching system",
        "Email funding alerts",
        "Deadline reminders",
        "Upcoming deadlines view",
        "Better filters",
      ],
    },
    {
      key: "premium",
      name: "Premium / AI",
      tag: "Best for advanced users",
      price: 79,
      alternatePrice: 99,
      cadence: "/month",
      description:
        "Everything in Pro plus AI analysis for grant fit, strength, and risk.",
      cta: "Choose Premium",
      onClick: () => startCheckout("premium"),
      featured: true,
      features: [
        "Everything in Pro",
        "Real-time notifications",
        "AI grant potential analysis using OpenAI API key",
        "Paste a grant and get funding potential, fit score, opportunity strength, and risk/priority summary",
        "Best for advanced users who want analysis, not just matching",
      ],
    },
  ];

  return (
    <SiteShell>
      <div className={styles.page}>
        <section className={styles.hero}>
          <div className={styles.heroInner}>
            <span className={styles.eyebrow}>Pricing</span>
            <h1 className={styles.title}>
              Pricing built for <em>grant discovery</em>, matching, and AI help.
            </h1>
            <p className={styles.subhead}>
              Start free, move into Pro for matching and alerts, or upgrade to
              Premium / AI for OpenAI-powered grant analysis.
            </p>
          </div>
        </section>

        <section className={styles.grid}>
          {plans.map((plan) => (
            <article
              key={plan.key}
              className={`${styles.card} ${
                plan.featured ? styles.cardFeatured : ""
              } ${plan.key === "premium" ? styles.cardPremium : ""}`}
            >
              <div className={styles.cardTopRow}>
                <span
                  className={`${styles.planBadge} ${
                    plan.featured
                      ? styles.planBadgeFeatured
                      : styles.planBadgeDefault
                  }`}
                >
                  {plan.tag}
                </span>
                {plan.key === "premium" ? (
                  <span className={styles.aiPill}>OpenAI</span>
                ) : null}
              </div>

              <div>
                <h3 className={styles.planName}>{plan.name}</h3>
                <p className={styles.planDesc}>{plan.description}</p>
              </div>

              <div className={styles.priceBlock}>
                <span className={styles.pricePrefix}>$</span>
                <span className={styles.priceValue}>{plan.price}</span>
                <span className={styles.priceSuffix}>{plan.cadence}</span>
              </div>

              {plan.alternatePrice ? (
                <p className={styles.altPrice}>
                  Or ${plan.alternatePrice}
                  {plan.cadence}.
                </p>
              ) : null}

              <button
                className={`${styles.cta} ${
                  plan.featured ? styles.ctaFeatured : styles.ctaDefault
                }`}
                type="button"
                onClick={plan.onClick}
              >
                {plan.cta} <span className={styles.ctaArrow}>→</span>
              </button>

              <div
                className={`${styles.divider} ${
                  plan.featured ? styles.dividerFeatured : ""
                }`}
              />

              <div
                className={`${styles.featureHeading} ${
                  plan.featured ? styles.featureHeadingFeatured : ""
                }`}
              >
                What&apos;s included
              </div>

              <ul className={styles.featureList}>
                {plan.features.map((feature) => (
                  <li key={feature}>
                    <span className={styles.checkIcon} />
                    <span>{feature}</span>
                  </li>
                ))}
              </ul>
            </article>
          ))}
        </section>
      </div>
    </SiteShell>
  );
}
