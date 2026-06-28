const express = require('express');
const cors = require('cors');
const path = require('path');
const fileUpload = require('express-fileupload');
const galaxiesRouter = require('./routes/galaxies');
const starsRouter = require('./routes/stars');
const planetsRouter = require('./routes/planets');

const app = express();

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(fileUpload());

// Configure Twig View Engine
app.set('views', path.join(__dirname, 'templates'));
app.set('view engine', 'twig');

// Serve static files from the public folder (disable serving index.html automatically for /)
app.use(express.static(path.join(__dirname, '../public'), { index: false }));

const { Galaxy, Star, Planet } = require('./models');

// Root route
app.get('/', async (req, res) => {
  const accept = req.headers.accept || '';
  if (accept.includes('text/html')) {
    try {
      const galaxyCount = await Galaxy.count();
      const starCount = await Star.count();
      const planetCount = await Planet.count();
      return res.render('views/home', { 
        galaxyCount, 
        starCount, 
        planetCount,
        activeTab: 'home'
      });
    } catch (err) {
      console.error(err);
      return res.status(500).render('views/error', { message: 'Failed to fetch dashboard counts', error: err });
    }
  }
  res.sendFile(path.join(__dirname, '../public/index.html'));
});

// API routes (JSON-only/REST client compatibility)
app.use('/api/galaxies', galaxiesRouter);
app.use('/api/stars', starsRouter);
app.use('/api/planets', planetsRouter);

// Browser/HTML routes (Content negotiation also supported here)
app.use('/galaxies', galaxiesRouter);
app.use('/stars', starsRouter);
app.use('/planets', planetsRouter);

// Fallback to serving index.html for all other non-API paths
app.get('*', (req, res, next) => {
  if (req.path.startsWith('/api')) {
    return next();
  }
  res.sendFile(path.join(__dirname, '../public/index.html'));
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  
  const accept = req.headers.accept || '';
  if (accept.includes('text/html')) {
    return res.status(500).render('views/error', { 
      message: 'Something went wrong on our server.',
      error: err 
    });
  }
  
  res.status(500).json({ error: 'Internal Server Error', details: err.message });
});

module.exports = app;
