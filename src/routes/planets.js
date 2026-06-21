const express = require('express');
const router = express.Router();
const { Planet, Star, Galaxy } = require('../models');

// GET all planets
router.get('/', async (req, res) => {
  try {
    const planets = await Planet.findAll({
      include: [
        { 
          model: Star, 
          as: 'stars',
          through: { attributes: [] },
          include: [{ model: Galaxy, as: 'galaxy' }]
        }
      ]
    });
    res.json(planets);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// GET planet by ID
router.get('/:id', async (req, res) => {
  try {
    const planet = await Planet.findByPk(req.params.id, {
      include: [
        { 
          model: Star, 
          as: 'stars',
          through: { attributes: [] },
          include: [{ model: Galaxy, as: 'galaxy' }]
        }
      ]
    });
    if (!planet) {
      return res.status(404).json({ error: 'Planet not found' });
    }
    res.json(planet);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// POST create planet
router.post('/', async (req, res) => {
  try {
    const { name, type, mass } = req.body;
    const planet = await Planet.create({ name, type, mass });
    res.status(201).json(planet);
  } catch (error) {
    if (error.name === 'SequelizeValidationError' || error.name === 'SequelizeUniqueConstraintError') {
      return res.status(400).json({ error: error.errors.map(e => e.message) });
    }
    res.status(500).json({ error: error.message });
  }
});

// PUT update planet
router.put('/:id', async (req, res) => {
  try {
    const { name, type, mass } = req.body;
    const planet = await Planet.findByPk(req.params.id);
    if (!planet) {
      return res.status(404).json({ error: 'Planet not found' });
    }
    await planet.update({ name, type, mass });
    const updatedPlanet = await Planet.findByPk(planet.id, {
      include: [
        { 
          model: Star, 
          as: 'stars',
          through: { attributes: [] },
          include: [{ model: Galaxy, as: 'galaxy' }]
        }
      ]
    });
    res.json(updatedPlanet);
  } catch (error) {
    if (error.name === 'SequelizeValidationError' || error.name === 'SequelizeUniqueConstraintError') {
      return res.status(400).json({ error: error.errors.map(e => e.message) });
    }
    res.status(500).json({ error: error.message });
  }
});

// DELETE planet
router.delete('/:id', async (req, res) => {
  try {
    const planet = await Planet.findByPk(req.params.id);
    if (!planet) {
      return res.status(404).json({ error: 'Planet not found' });
    }
    await planet.destroy();
    res.status(204).end();
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
