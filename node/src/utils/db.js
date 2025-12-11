import pkg from "pg";
const { Pool, types } = pkg;

// Postgres OIDs for timestamp types (fallback to builtins if available)
const { TIMESTAMP, TIMESTAMPTZ } = types?.builtins || {};
const TIMESTAMP_OID = TIMESTAMP ?? 1114;
const TIMESTAMPTZ_OID = TIMESTAMPTZ ?? 1184;

const DEFAULT_TZ_OFFSET = process.env.DB_TZ_OFFSET || "+07:00";
const parseTimestamp = (value) => {
  if (!value) return null;
  const normalized = value.replace(" ", "T");
  return new Date(`${normalized}${DEFAULT_TZ_OFFSET}`);
};

types.setTypeParser(TIMESTAMP_OID, parseTimestamp);
types.setTypeParser(TIMESTAMPTZ_OID, parseTimestamp);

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
