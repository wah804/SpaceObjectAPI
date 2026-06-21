const express = require('express');
const cors = require('cors');
const path = require('path');
const galaxiesRouter = require('./routes/galaxies');
const starsRouter = require('./routes/stars');
const planetsRouter = require('./routes/planets');

const app = express();

app.use(cors());
app.use(express.json());

// Serve static dashboard files from the public folder
app.use(express.static(path.join(__dirname, '../public')));

// API routes
app.use('/api/galaxies', galaxiesRouter);
app.use('/api/stars', starsRouter);
app.use('/api/planets', planetsRouter);

// Fallback to serving index.html for all non-API paths (SPA routing fallback)
app.get('*', (req, res, next) => {
  if (req.path.startsWith('/api')) {
    return next();
  }
  res.sendFile(path.join(__dirname, '../public/index.html'));
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ error: 'Internal Server Error', details: err.message });
});

module.exports = app;
