const express = require('express');
const router = express.Router();
const { Galaxy, Star } = require('../models');

// GET all galaxies
router.get('/', async (req, res) => {
  try {
    const includeStars = req.query.include === 'stars';
    const options = includeStars ? { include: [{ model: Star, as: 'stars' }] } : {};
    const galaxies = await Galaxy.findAll(options);
    res.json(galaxies);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// GET galaxy by ID
router.get('/:id', async (req, res) => {
  try {
    const galaxy = await Galaxy.findByPk(req.params.id, {
      include: [{ model: Star, as: 'stars' }]
    });
    if (!galaxy) {
      return res.status(404).json({ error: 'Galaxy not found' });
    }
    res.json(galaxy);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// POST create galaxy
router.post('/', async (req, res) => {
  try {
    const { name, type, distanceLightYears } = req.body;
    const galaxy = await Galaxy.create({ name, type, distanceLightYears });
    res.status(201).json(galaxy);
  } catch (error) {
    if (error.name === 'SequelizeValidationError' || error.name === 'SequelizeUniqueConstraintError') {
      return res.status(400).json({ error: error.errors.map(e => e.message) });
    }
    res.status(500).json({ error: error.message });
  }
});

// PUT update galaxy
router.put('/:id', async (req, res) => {
  try {
    const { name, type, distanceLightYears } = req.body;
    const galaxy = await Galaxy.findByPk(req.params.id);
    if (!galaxy) {
      return res.status(404).json({ error: 'Galaxy not found' });
    }
    await galaxy.update({ name, type, distanceLightYears });
    res.json(galaxy);
  } catch (error) {
    if (error.name === 'SequelizeValidationError' || error.name === 'SequelizeUniqueConstraintError') {
      return res.status(400).json({ error: error.errors.map(e => e.message) });
    }
    res.status(500).json({ error: error.message });
  }
});

// DELETE galaxy
router.delete('/:id', async (req, res) => {
  try {
    const galaxy = await Galaxy.findByPk(req.params.id);
    if (!galaxy) {
      return res.status(404).json({ error: 'Galaxy not found' });
    }
    await galaxy.destroy();
    res.status(204).end();
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
