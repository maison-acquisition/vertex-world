// Petite requête ponctuelle sur la base : node scripts/sql.mjs "SELECT ..."
import { connect } from "./mariadb.mjs";

const c = await connect();
const [r] = await c.query(process.argv[2]);
console.log(Array.isArray(r) ? `${r.length} ligne(s) ${JSON.stringify(r).slice(0, 800)}` : `${r.affectedRows} ligne(s) touchée(s)`);
await c.end();
