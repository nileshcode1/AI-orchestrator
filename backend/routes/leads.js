const express = require("express");
const db = require("../db");

const router = express.Router();

router.post("/", async (req, res) => {
  const { email } = req.body;

  if (!email) {
    return res.status(400).json({ error: "email_required" });
  }

  try {
    const result = await db.query(
      "INSERT INTO leads (email) VALUES ($1) RETURNING *",
      [email],
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "server_error" });
  }
});

module.exports = router;
