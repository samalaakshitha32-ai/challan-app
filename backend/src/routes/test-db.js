const { Pool } = require("pg");
require("dotenv").config();

console.log("Testing connection with:", process.env.DATABASE_URL?.replace(/:[^:@]+@/, ":****@"));

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
});

pool.query("SELECT NOW()")
  .then((result) => {
    console.log("SUCCESS! Database connected. Server time:", result.rows[0].now);
    process.exit(0);
  })
  .catch((err) => {
    console.log("FAILED to connect. Real error below:");
    console.log(err.message);
    process.exit(1);
  });