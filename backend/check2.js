const db = require("./db");
async function check() {
  const result = await db.query(
    "SELECT column_name, is_nullable FROM information_schema.columns WHERE table_name = 'grants'",
  );
  console.log(result.rows);
  db.pool.end();
}
check();
