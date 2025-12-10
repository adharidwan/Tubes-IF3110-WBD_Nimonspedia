import pkg from "pg";
const { Pool, types } = pkg;

const DEFAULT_TZ_OFFSET = process.env.DB_TZ_OFFSET || "+07:00";
types.setTypeParser(TIMESTAMP_OID, (value) => {
  if (!value) return null;
  const normalized = value.replace(" ", "T");
  return new Date(`${normalized}${DEFAULT_TZ_OFFSET}`);
});

const connectionString = process.env.DATABASE_URL || "postgresql://postgres:postgres@db:5432/nimonspedia";

const pool = new Pool({
  connectionString,
});

pool.on("connect", (client) => {
  client.query("SET TIME ZONE 'Asia/Jakarta'").catch((err) => {
    console.error("Failed to set timezone on PG connection:", err);
  });
});

pool.on("error", (err) => {
  console.error("Unexpected PG error:", err);
});

export default {
  query: (text, params) => pool.query(text, params),
  connect: () => pool.connect(),
};
