const express = require("express");
const db = require("../db");

const router = express.Router();

// Lightweight admin users listing for MVP admin portal
router.get("/users", async (req, res) => {
  try {
    const limit = Math.min(Number(req.query.limit) || 200, 500);

    const usersResult = await db.query(
      `SELECT
         id,
         name,
         email,
         subscription_status,
         plan_expiry,
         created_at
       FROM users
       ORDER BY created_at DESC
       LIMIT $1`,
      [limit],
    );

    const statsResult = await db.query(
      `SELECT
         COUNT(*)::int AS total_users,
         COUNT(*) FILTER (WHERE COALESCE(subscription_status, 'free') <> 'free')::int AS paid_users,
         COUNT(*) FILTER (WHERE created_at >= NOW() - INTERVAL '30 days')::int AS new_last_30_days
       FROM users`,
    );

    return res.json({
      users: usersResult.rows,
      stats: statsResult.rows[0] || {
        total_users: 0,
        paid_users: 0,
        new_last_30_days: 0,
      },
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "server_error" });
  }
});

module.exports = router;
