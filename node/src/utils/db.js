import pkg from "pg";
const { Pool } = pkg;

const connectionString = process.env.DATABASE_URL || "postgresql://postgres:postgres@db:5432/nimonspedia";

const pool = new Pool({
  connectionString,
});

// Ensure all connections use Asia/Jakarta timezone so timestamps align with FE/BE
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
