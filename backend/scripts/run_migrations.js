const fs = require("fs");
const path = require("path");
const db = require("../db");

(async () => {
  try {
    const p = path.join(__dirname, "..", "db", "migrations.sql");
    const sql = fs.readFileSync(p, "utf8");
    console.log("Applying migrations from", p);
    await db.pool.query(sql);
    console.log("Migrations applied successfully");
    process.exit(0);
  } catch (err) {
    console.error("Migration failed:", err);
    process.exit(1);
  }
})();
