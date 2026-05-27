const express = require("express");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const crypto = require("crypto");
const db = require("../db");
const { sendMail } = require("../email");
require("dotenv").config();

const router = express.Router();
const JWT_SECRET = process.env.JWT_SECRET || "change_me";
const APP_URL = process.env.APP_URL || "http://localhost:3000"; // Frontend base URL for reset link

function createToken(user) {
  return jwt.sign({ id: user.id, email: user.email }, JWT_SECRET, {
    expiresIn: "30d",
  });
}

function authHeaderToToken(authHeader) {
  if (!authHeader) return null;
  const [scheme, token] = authHeader.split(" ");
  if (scheme !== "Bearer" || !token) return null;
  return token;
}

router.post("/signup", async (req, res) => {
  const { name, email, password } = req.body;
  if (!name || !email || !password) {
    return res.status(400).json({ error: "name_email_password_required" });
  }

  try {
    const hash = await bcrypt.hash(password, 10);
    const result = await db.query(
      "INSERT INTO users (name,email,password) VALUES ($1,$2,$3) RETURNING id, name, email, subscription_status, plan_expiry",
      [name, email, hash],
    );
    const user = result.rows[0];
    const token = createToken(user);
    res.json({ user, token });
  } catch (err) {
    if (err.code === "23505") {
      return res.status(409).json({ error: "email_already_exists" });
    }
    console.error(err);
    res.status(500).json({ error: "server_error" });
  }
});

router.post("/login", async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ error: "email_password_required" });
  }

  try {
    const result = await db.query("SELECT * FROM users WHERE email=$1", [
      email,
    ]);
    if (!result.rows.length)
      return res.status(401).json({ error: "invalid_credentials" });
    const user = result.rows[0];
    const ok = await bcrypt.compare(password, user.password);
    if (!ok) return res.status(401).json({ error: "invalid_credentials" });
    const token = createToken(user);
    res.json({
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        subscription_status: user.subscription_status,
      },
      token,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "server_error" });
  }
});

router.get("/me", async (req, res) => {
  const token = authHeaderToToken(req.headers.authorization);
  if (!token) {
    return res.status(401).json({ error: "token_required" });
  }

  try {
    const payload = jwt.verify(token, JWT_SECRET);
    const result = await db.query(
      "SELECT id, name, email, subscription_status, plan_expiry FROM users WHERE id=$1",
      [payload.id],
    );

    if (!result.rows.length) {
      return res.status(404).json({ error: "user_not_found" });
    }

    res.json({ user: result.rows[0] });
  } catch (err) {
    return res.status(401).json({ error: "invalid_token" });
  }
});

module.exports = router;

// Forgot password (link-based)
router.post("/forgot-password", async (req, res) => {
  const { email } = req.body || {};
  if (!email) return res.status(400).json({ error: "email_required" });

  try {
    const result = await db.query(
      "SELECT id, email, name FROM users WHERE email=$1",
      [email],
    );
    // Always respond success to avoid user enumeration
    if (!result.rows.length) {
      return res.json({ ok: true });
    }

    const user = result.rows[0];
    const token = crypto.randomBytes(32).toString("hex");
    const token_hash = crypto.createHash("sha256").update(token).digest("hex");
    const expiresAt = new Date(Date.now() + 1000 * 60 * 60); // 1 hour

    await db.query(
      `INSERT INTO password_reset_tokens (user_id, token_hash, expires_at) VALUES ($1,$2,$3)`,
      [user.id, token_hash, expiresAt],
    );

    const resetLink = `${APP_URL}/reset-password?token=${token}`;
    await sendMail({
      to: user.email,
      subject: "Reset your password",
      html: `
        <p>Hi ${user.name || "there"},</p>
        <p>You requested to reset your password. Click the link below to set a new password. This link expires in 1 hour.</p>
        <p><a href="${resetLink}">Reset your password</a></p>
        <p>If you did not request this, you can safely ignore this email.</p>
      `,
    });

    return res.json({ ok: true });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "server_error" });
  }
});

// Reset password (link-based)
router.post("/reset-password", async (req, res) => {
  const { token, new_password } = req.body || {};
  if (!token || !new_password) {
    return res.status(400).json({ error: "token_and_new_password_required" });
  }

  try {
    const token_hash = crypto.createHash("sha256").update(token).digest("hex");
    const tRes = await db.query(
      `SELECT prt.*, u.email
       FROM password_reset_tokens prt
       JOIN users u ON u.id = prt.user_id
       WHERE prt.token_hash=$1
         AND prt.used_at IS NULL
         AND prt.expires_at > NOW()
       ORDER BY prt.id DESC
       LIMIT 1`,
      [token_hash],
    );

    if (!tRes.rows.length) {
      return res.status(400).json({ error: "invalid_or_expired_token" });
    }

    const row = tRes.rows[0];
    const hash = await bcrypt.hash(new_password, 10);

    await db.query("BEGIN");
    await db.query("UPDATE users SET password=$1 WHERE id=$2", [
      hash,
      row.user_id,
    ]);
    await db.query(
      "UPDATE password_reset_tokens SET used_at=NOW() WHERE id=$1",
      [row.id],
    );
    await db.query("COMMIT");

    return res.json({ ok: true });
  } catch (err) {
    await db.query("ROLLBACK").catch(() => {});
    console.error(err);
    return res.status(500).json({ error: "server_error" });
  }
});

// Forgot password via OTP
router.post("/forgot-password-otp", async (req, res) => {
  const { email } = req.body || {};
  if (!email) return res.status(400).json({ error: "email_required" });

  try {
    const result = await db.query(
      "SELECT id, email, name FROM users WHERE email=$1",
      [email],
    );
    // Return explicit not-found so frontend can guide user to signup
    if (!result.rows.length)
      return res.status(404).json({ error: "user_not_found" });

    const user = result.rows[0];
    const otp = String(Math.floor(100000 + Math.random() * 900000)); // 6-digit
    const otp_hash = crypto.createHash("sha256").update(otp).digest("hex");
    const expiresAt = new Date(Date.now() + 1000 * 60 * 10); // 10 minutes

    await db.query(
      `INSERT INTO password_reset_tokens (user_id, otp_code_hash, expires_at)
       VALUES ($1,$2,$3)`,
      [user.id, otp_hash, expiresAt],
    );

    await sendMail({
      to: user.email,
      subject: "Your AGA password reset code",
      html: `
        <p>Hi ${user.name || "there"},</p>
        <p>Your one-time password (OTP) to reset your account is:</p>
        <p style="font-size:24px; font-weight:700; letter-spacing:3px;">${otp}</p>
        <p>This code expires in 10 minutes. If you didn't request this, you can ignore this email.</p>
      `,
    });

    return res.json({ ok: true });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "server_error" });
  }
});

// Verify OTP and create a short-lived reset session token
router.post("/verify-reset-otp", async (req, res) => {
  const { email, otp } = req.body || {};
  if (!email || !otp)
    return res.status(400).json({ error: "email_and_otp_required" });
  try {
    const u = await db.query("SELECT id FROM users WHERE email=$1", [email]);
    if (!u.rows.length)
      return res.status(404).json({ error: "user_not_found" });
    const userId = u.rows[0].id;
    const otp_hash = crypto
      .createHash("sha256")
      .update(String(otp))
      .digest("hex");

    const r = await db.query(
      `SELECT * FROM password_reset_tokens
       WHERE user_id=$1 AND otp_code_hash=$2 AND used_at IS NULL AND expires_at > NOW()
       ORDER BY id DESC LIMIT 1`,
      [userId, otp_hash],
    );
    if (!r.rows.length)
      return res.status(400).json({ error: "invalid_or_expired_code" });

    const resetSession = crypto.randomBytes(32).toString("hex");
    const reset_hash = crypto
      .createHash("sha256")
      .update(resetSession)
      .digest("hex");
    await db.query(
      `UPDATE password_reset_tokens SET verified_at=NOW(), reset_session_hash=$1 WHERE id=$2`,
      [reset_hash, r.rows[0].id],
    );
    return res.json({ ok: true, reset_session: resetSession });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "server_error" });
  }
});

// Reset password using verified session token
router.post("/reset-password-otp", async (req, res) => {
  const { reset_session, new_password } = req.body || {};
  if (!reset_session || !new_password)
    return res.status(400).json({ error: "session_and_new_password_required" });

  try {
    const session_hash = crypto
      .createHash("sha256")
      .update(reset_session)
      .digest("hex");
    const r = await db.query(
      `SELECT * FROM password_reset_tokens
       WHERE reset_session_hash=$1 AND used_at IS NULL AND verified_at IS NOT NULL AND expires_at > NOW()
       ORDER BY id DESC LIMIT 1`,
      [session_hash],
    );
    if (!r.rows.length)
      return res.status(400).json({ error: "invalid_or_expired_session" });
    const row = r.rows[0];

    const hash = await bcrypt.hash(new_password, 10);
    await db.query("BEGIN");
    await db.query("UPDATE users SET password=$1 WHERE id=$2", [
      hash,
      row.user_id,
    ]);
    await db.query(
      "UPDATE password_reset_tokens SET used_at=NOW() WHERE id=$1",
      [row.id],
    );
    await db.query("COMMIT");
    return res.json({ ok: true });
  } catch (err) {
    await db.query("ROLLBACK").catch(() => {});
    console.error(err);
    return res.status(500).json({ error: "server_error" });
  }
});
