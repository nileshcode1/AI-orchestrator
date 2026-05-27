const db = require('./db'); db.query('SELECT column_name FROM information_schema.columns WHERE table_name = ''grants''').then(res => {console.log(res.rows.map(r=>r.column_name)); db.pool.end()});
