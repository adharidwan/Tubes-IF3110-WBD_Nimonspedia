import pkg from "pg";
const { Pool } = pkg;

const connectionString = process.env.DATABASE_URL || "postgresql://postgres:postgres@db:5432/nimonspedia";

const pool = new Pool({
  connectionString,
});

pool.on("error", (err) => {
  console.error("Unexpected PG error:", err);
});

export default {
  query: (text, params) => pool.query(text, params),
};
