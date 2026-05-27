const { Pool } = require("pg");
require("dotenv").config();

// Determine SSL usage based on connection string and env overrides
const connectionString = process.env.DATABASE_URL;
const raw = String(connectionString || "");
const isLocalHost = /localhost|127\.0\.0\.1/i.test(raw);
const sslModeDisable = /sslmode=disable/i.test(raw);
const envDisable =
  String(process.env.DATABASE_SSL || "").toLowerCase() === "false";

// Use SSL for cloud DBs by default; disable for local or explicit opt-out
const useSSL = !(isLocalHost || sslModeDisable || envDisable);

const pool = new Pool({
  connectionString,
  ssl: useSSL ? { rejectUnauthorized: false } : false,
});

module.exports = {
  query: (text, params) => pool.query(text, params),
  connect: async () => {
    await pool.query("SELECT 1");
    console.log("Database connected");
  },
  pool,
};
