const db = require("./db");
async function fix() {
  try {
    await db.query("ALTER TABLE grants ALTER COLUMN name DROP NOT NULL;");
    console.log("Fixed name column");
  } catch (e) {
    console.log(
      "Error fixing name column (might already be fixed or column might not exist):",
      e.message,
    );
  }

  db.pool.end();
}
fix();
