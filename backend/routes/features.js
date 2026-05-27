const express = require("express");
const jwt = require("jsonwebtoken");
const db = require("../db");
require("dotenv").config();

const router = express.Router();
const JWT_SECRET = process.env.JWT_SECRET || "change_me";

function authHeaderToToken(authHeader) {
  if (!authHeader) return null;
  const [scheme, token] = String(authHeader).split(" ");
  if (scheme !== "Bearer" || !token) return null;
  return token;
}

// Plan definitions and feature flags
const PLAN_DEFS = {
  free: {
    name: "Free",
    price: 0,
    features: {
      full_grant_database_access: false,
      matching_system: false,
      personalized_recommendations: false,
      search_and_filters: true,
      save_bookmark_grants: true,
      email_funding_alerts: false,
      deadline_reminders: false,

      // Growth features (all false on free)
      priority_funding_alerts: false,
      real_time_notifications: false,
      advanced_filtering: false,
      funding_opportunity_tracking: false,
      weekly_curated_opportunities: false,
      application_tracking_system: false,
      custom_watchlists: false,
      deadline_management_center: false,
      enhanced_dashboard_experience: false,
      premium_resources_tools: false,
      better_notification_system: false,
      calendar_style_tracking: false,
      expanded_saved_opportunities: false,
      priority_support: false,

      // Strategic features (all false on free)
      team_member_access: false,
      multiple_user_accounts: false,
      shared_workspace_dashboard: false,
      team_collaboration_functionality: false,
      export_download_functionality: false,
      organization_management: false,
      advanced_analytics_reporting: false,
      shared_funding_calendar: false,
      team_level_tracking: false,
      internal_notes_comments: false,
      higher_usage_limits: false,
      priority_onboarding_support: false,
      future_crm_compatibility: false,
    },
    limits: {
      saved_opportunities: 20,
      watchlists: 1,
      team_seats: 1,
    },
  },
  pro: {
    name: "Pro",
    price: 29,
    features: {
      full_grant_database_access: true,
      matching_system: true,
      personalized_recommendations: false,
      search_and_filters: true,
      save_bookmark_grants: true,
      email_funding_alerts: true,
      deadline_reminders: true,

      // Premium-only features (off for Pro)
      priority_funding_alerts: false,
      real_time_notifications: false,
      advanced_filtering: false,
      funding_opportunity_tracking: false,
      weekly_curated_opportunities: false,
      application_tracking_system: false,
      custom_watchlists: false,
      deadline_management_center: false,
      enhanced_dashboard_experience: false,
      premium_resources_tools: false,
      better_notification_system: false,
      calendar_style_tracking: false,
      expanded_saved_opportunities: false,
      priority_support: false,

      // Team features
      team_member_access: false,
      multiple_user_accounts: false,
      shared_workspace_dashboard: false,
      team_collaboration_functionality: false,
      export_download_functionality: false,
      organization_management: false,
      advanced_analytics_reporting: false,
      shared_funding_calendar: false,
      team_level_tracking: false,
      internal_notes_comments: false,
      higher_usage_limits: false,
      priority_onboarding_support: false,
      future_crm_compatibility: false,
    },
    limits: {
      saved_opportunities: 200,
      watchlists: 3,
      team_seats: 1,
    },
  },
  premium: {
    name: "Premium / AI",
    price: 79,
    features: {
      // Everything in Pro
      full_grant_database_access: true,
      matching_system: true,
      personalized_recommendations: false,
      search_and_filters: true,
      save_bookmark_grants: true,
      email_funding_alerts: true,
      deadline_reminders: true,

      // Premium additions
      real_time_notifications: true,
      advanced_filtering: true,
      funding_opportunity_tracking: true,
      weekly_curated_opportunities: true,
      application_tracking_system: true,
      custom_watchlists: true,
      deadline_management_center: true,
      enhanced_dashboard_experience: true,
      premium_resources_tools: true,
      better_notification_system: true,
      calendar_style_tracking: true,
      expanded_saved_opportunities: true,
      priority_support: true,
      ai_grant_potential_analysis: true,
      ai_fit_score_analysis: true,
      ai_opportunity_strength_summary: true,
      ai_risk_priority_summary: true,

      // Team-only remain off
      team_member_access: false,
      multiple_user_accounts: false,
      shared_workspace_dashboard: false,
      team_collaboration_functionality: false,
      export_download_functionality: false,
      organization_management: false,
      advanced_analytics_reporting: false,
      shared_funding_calendar: false,
      team_level_tracking: false,
      internal_notes_comments: false,
      higher_usage_limits: false,
      priority_onboarding_support: false,
      future_crm_compatibility: false,
    },
    limits: {
      saved_opportunities: 1000,
      watchlists: 10,
      team_seats: 1,
    },
  },
};

function normalizePlanSlug(value) {
  if (!value) return "free";
  const v = String(value).toLowerCase();
  if (v === "launch") return "pro";
  if (v === "growth" || v === "strategic") return "premium";
  if (["pro", "premium"].includes(v)) return v;
  return "free";
}

async function resolveUserPlan(userId) {
  // Primary source: users.subscription_status + plan_expiry
  const u = await db.query(
    "SELECT subscription_status, plan_expiry FROM users WHERE id=$1",
    [userId],
  );
  if (u.rows.length) {
    const { subscription_status, plan_expiry } = u.rows[0];
    const slug = normalizePlanSlug(subscription_status);
    const active = !plan_expiry || new Date(plan_expiry).getTime() > Date.now();
    if (slug !== "free" && active)
      return { slug, expires_at: plan_expiry || null };
  }

  // Fallback: most recent successful payment's plan
  const p = await db.query(
    `SELECT plan, status FROM payments
     WHERE user_id=$1
     ORDER BY id DESC
     LIMIT 1`,
    [userId],
  );
  if (p.rows.length) {
    const row = p.rows[0];
    if (String(row.status).toLowerCase() === "success") {
      const slug = normalizePlanSlug(row.plan);
      return { slug, expires_at: null };
    }
  }

  return { slug: "free", expires_at: null };
}

router.get("/feature-flags", async (req, res) => {
  try {
    const token = authHeaderToToken(req.headers.authorization);
    if (!token) return res.status(401).json({ error: "token_required" });

    const payload = jwt.verify(token, JWT_SECRET);

    let slug = "free";
    let expires_at = null;
    try {
      const r = await resolveUserPlan(payload.id);
      slug = r.slug;
      expires_at = r.expires_at;
    } catch (e) {
      if (String(process.env.ALLOW_DBLESS || "").toLowerCase() === "true") {
        console.warn("DB unavailable; returning Free plan (DB-less mode)");
        slug = "free";
        expires_at = null;
      } else {
        throw e;
      }
    }

    const planDef = PLAN_DEFS[slug] || PLAN_DEFS.free;
    const status =
      slug === "free"
        ? "free"
        : expires_at && new Date(expires_at).getTime() <= Date.now()
          ? "expired"
          : "active";

    return res.json({
      plan: {
        slug,
        name: planDef.name,
        price: planDef.price,
        status,
        expires_at,
      },
      features: planDef.features,
      limits: planDef.limits,
    });
  } catch (err) {
    if (err && err.name === "JsonWebTokenError") {
      return res.status(401).json({ error: "invalid_token" });
    }
    console.error(err);
    return res.status(500).json({ error: "server_error" });
  }
});

// Optional: public listing of plans (no auth)
router.get("/plans", (req, res) => {
  const out = Object.entries(PLAN_DEFS).map(([slug, def]) => ({
    slug,
    name: def.name,
    price: def.price,
    features: def.features,
    limits: def.limits,
  }));
  res.json({ plans: out });
});

module.exports = router;
