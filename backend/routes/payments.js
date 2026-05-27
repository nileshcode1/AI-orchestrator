const express = require("express");
const jwt = require("jsonwebtoken");
const crypto = require("crypto");
const Razorpay = require("razorpay");
const db = require("../db");
require("dotenv").config();

const router = express.Router();

const JWT_SECRET = process.env.JWT_SECRET || "change_me";
const RZP_KEY_ID = process.env.RAZORPAY_KEY_ID;
const RZP_KEY_SECRET = process.env.RAZORPAY_KEY_SECRET;
const USD_TO_INR = Number(process.env.EXCHANGE_USD_TO_INR || 83.0);

function authHeaderToToken(authHeader) {
  if (!authHeader) return null;
  const [scheme, token] = String(authHeader).split(" ");
  if (scheme !== "Bearer" || !token) return null;
  return token;
}

function normalizePlanSlug(value) {
  const v = String(value || "").toLowerCase();
  if (v === "launch") return "pro";
  if (v === "growth" || v === "strategic") return "premium";
  if (["free", "pro", "premium"].includes(v)) return v;
  return "free";
}

const PLAN_USD = {
  free: 0,
  pro: 29,
  premium: 79,
};

function planAmountPaise(slug) {
  const usd = PLAN_USD[slug] || 0;
  const inr = usd * USD_TO_INR; // rupees
  const paise = Math.round(inr * 100);
  return paise;
}

function ensureRazorpayConfigured() {
  if (!RZP_KEY_ID || !RZP_KEY_SECRET)
    throw new Error("razorpay_not_configured");
}

function createRazorpayClient() {
  ensureRazorpayConfigured();
  return new Razorpay({ key_id: RZP_KEY_ID, key_secret: RZP_KEY_SECRET });
}

// Create an order for a subscription plan (INR)
router.post("/order", async (req, res) => {
  try {
    const token = authHeaderToToken(req.headers.authorization);
    if (!token) return res.status(401).json({ error: "token_required" });
    const payload = jwt.verify(token, JWT_SECRET);

    const plan = normalizePlanSlug(req.body?.plan);
    if (!plan || plan === "free") {
      return res.status(400).json({ error: "invalid_plan" });
    }

    const amount = planAmountPaise(plan);
    if (amount <= 0) return res.status(400).json({ error: "invalid_amount" });

    const rzp = createRazorpayClient();
    const receipt = `sub_${plan}_${payload.id}_${Date.now()}`;
    const order = await rzp.orders.create({
      amount,
      currency: "INR",
      receipt,
      notes: { user_id: String(payload.id), plan },
    });

    // Optionally store a created record (status=created)
    await db.query(
      "INSERT INTO payments (user_id, payment_id, status, plan) VALUES ($1,$2,$3,$4)",
      [payload.id, order.id, "created", plan],
    );

    // Prefill user email if available
    const u = await db.query("SELECT name, email FROM users WHERE id=$1", [
      payload.id,
    ]);

    return res.json({
      key_id: RZP_KEY_ID,
      order,
      plan,
      amount,
      currency: "INR",
      customer: u.rows[0] || {},
    });
  } catch (err) {
    if (err && err.name === "JsonWebTokenError")
      return res.status(401).json({ error: "invalid_token" });
    if (err && err.message === "razorpay_not_configured")
      return res.status(500).json({ error: "razorpay_not_configured" });
    console.error(err);
    return res.status(500).json({ error: "server_error" });
  }
});

// Verify payment signature and activate plan (30 days)
router.post("/verify", async (req, res) => {
  try {
    const token = authHeaderToToken(req.headers.authorization);
    if (!token) return res.status(401).json({ error: "token_required" });
    const payload = jwt.verify(token, JWT_SECRET);

    const { razorpay_order_id, razorpay_payment_id, razorpay_signature, plan } =
      req.body || {};
    const slug = normalizePlanSlug(plan);
    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature)
      return res.status(400).json({ error: "missing_fields" });
    if (slug === "free") return res.status(400).json({ error: "invalid_plan" });

    ensureRazorpayConfigured();
    const body = `${razorpay_order_id}|${razorpay_payment_id}`;
    const expected = crypto
      .createHmac("sha256", RZP_KEY_SECRET)
      .update(body)
      .digest("hex");
    if (expected !== razorpay_signature)
      return res.status(400).json({ error: "signature_mismatch" });

    // Mark payment success
    await db.query(
      "INSERT INTO payments (user_id, payment_id, status, plan) VALUES ($1,$2,$3,$4)",
      [payload.id, razorpay_payment_id, "success", slug],
    );

    // Activate user plan for 30 days
    const expires = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
    await db.query(
      "UPDATE users SET subscription_status=$1, plan_expiry=$2 WHERE id=$3",
      [slug, expires, payload.id],
    );

    return res.json({
      ok: true,
      plan: slug,
      expires_at: expires.toISOString(),
    });
  } catch (err) {
    if (err && err.name === "JsonWebTokenError")
      return res.status(401).json({ error: "invalid_token" });
    if (err && err.message === "razorpay_not_configured")
      return res.status(500).json({ error: "razorpay_not_configured" });
    console.error(err);
    return res.status(500).json({ error: "server_error" });
  }
});

// Activate free plan for logged-in user (no payment)
router.post("/activate-free", async (req, res) => {
  try {
    const token = authHeaderToToken(req.headers.authorization);
    if (!token) return res.status(401).json({ error: "token_required" });
    const payload = jwt.verify(token, JWT_SECRET);

    await db.query(
      "UPDATE users SET subscription_status='free', plan_expiry=NULL WHERE id=$1",
      [payload.id],
    );
    await db.query(
      "INSERT INTO payments (user_id, payment_id, status, plan) VALUES ($1,$2,$3,$4)",
      [payload.id, null, "free", "free"],
    );
    return res.json({ ok: true, plan: "free" });
  } catch (err) {
    if (err && err.name === "JsonWebTokenError")
      return res.status(401).json({ error: "invalid_token" });
    console.error(err);
    return res.status(500).json({ error: "server_error" });
  }
});

module.exports = router;
