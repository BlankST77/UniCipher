const express = require('express');
const path = require('path');
const userRoutes = require('./routers/User.router');
const cipherRoutes = require('./routers/Cipher.router');
const savedKeysRoutes = require('./routers/SavedKeys.router');

const app = express();
app.disable('x-powered-by');
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: false, limit: '1mb' }));

app.get('/api/health', (req, res) => res.json({ status: 'ok', application: 'UniCipher' }));
app.use('/api/users', userRoutes);
app.use('/api/ciphers', cipherRoutes);
app.use('/api/savedkeys', savedKeysRoutes);

const publicDirectory = path.join(__dirname, 'public');
app.get(['/', '/ciphers'], (req, res) => res.sendFile(path.join(publicDirectory, 'cipher.html')));
app.use(express.static(publicDirectory, { index: false }));

app.use((req, res) => res.status(404).json({ message: 'Route not found.' }));

// Four arguments are required for Express to recognize an error handler.
app.use((error, req, res, next) => {
  if (res.headersSent) return next(error);
  if (error.code === '23505') return res.status(409).json({ message: 'Username already exists.' });
  if (error.type === 'entity.parse.failed')
    return res.status(400).json({ message: 'Invalid JSON body.' });
  if (error.type === 'entity.too.large')
    return res.status(413).json({ message: 'Request body is too large.' });
  console.error('Request failed:', error.message);
  return res.status(500).json({ message: 'Internal server error.' });
});

// Vercel imports this module; only server.js starts a local port listener.
module.exports = app;
