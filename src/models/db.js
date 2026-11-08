const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '..', '.env'), quiet: true });
const { Pool } = require('pg');

// Configure DATABASE_URL in the project root .env file.
// The URL may include the PostgreSQL provider's required sslmode.
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  max: 5,
  connectionTimeoutMillis: 5000,
  idleTimeoutMillis: 10000,
  allowExitOnIdle: true,
});

pool.on('error', (error) =>
  console.error('Unexpected PostgreSQL connection error:', error.message),
);

module.exports = pool;
