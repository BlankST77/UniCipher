const http = require('http');
const app = require('./app');
const pool = require('./models/db');

const port = Number(process.env.PORT || 3000);
const server = http.createServer(app);

async function start() {
  await pool.query('SELECT 1');
  server.listen(port, () => console.log(`UniCipher API is running at http://localhost:${port}`));
}

function shutdown() {
  const timeout = setTimeout(() => process.exit(1), 10000);
  timeout.unref();
  server.close(() =>
    pool
      .end()
      .then(() => process.exit(0))
      .catch(() => process.exit(1)),
  );
}

server.on('error', (error) => {
  console.error('Unable to start HTTP server:', error.message);
  pool.end().finally(() => process.exit(1));
});

process.once('SIGTERM', shutdown);
process.once('SIGINT', shutdown);

start().catch((error) => {
  console.error('Unable to connect to PostgreSQL:', error.message);
  pool.end().finally(() => process.exit(1));
});
