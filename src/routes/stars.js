const express = require('express');
const router = express.Router();
const { Star, Galaxy, Planet } = require('../models');

// GET all stars
router.get('/', async (req, res) => {
  try {
    const stars = await Star.findAll({
      include: [
        { model: Galaxy, as: 'galaxy' },
        { model: Planet, as: 'planets', through: { attributes: [] } }
      ]
    });
    res.json(stars);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// GET star by ID
router.get('/:id', async (req, res) => {
  try {
    const star = await Star.findByPk(req.params.id, {
      include: [
        { model: Galaxy, as: 'galaxy' },
        { model: Planet, as: 'planets', through: { attributes: [] } }
      ]
    });
    if (!star) {
      return res.status(404).json({ error: 'Star not found' });
    }
    res.json(star);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// POST create star
router.post('/', async (req, res) => {
  try {
    const { name, spectralType, luminosity, galaxyId } = req.body;
    // Check if galaxy exists first
    const galaxy = await Galaxy.findByPk(galaxyId);
    if (!galaxy) {
      return res.status(400).json({ error: ['Associated Galaxy not found'] });
    }
    const star = await Star.create({ name, spectralType, luminosity, galaxyId });
    // Reload to get association details
    const createdStar = await Star.findByPk(star.id, {
      include: [{ model: Galaxy, as: 'galaxy' }]
    });
    res.status(201).json(createdStar);
  } catch (error) {
    if (error.name === 'SequelizeValidationError' || error.name === 'SequelizeUniqueConstraintError') {
      return res.status(400).json({ error: error.errors.map(e => e.message) });
    }
    res.status(500).json({ error: error.message });
  }
});

// PUT update star
router.put('/:id', async (req, res) => {
  try {
    const { name, spectralType, luminosity, galaxyId } = req.body;
    const star = await Star.findByPk(req.params.id);
    if (!star) {
      return res.status(404).json({ error: 'Star not found' });
    }
    if (galaxyId) {
      const galaxy = await Galaxy.findByPk(galaxyId);
      if (!galaxy) {
        return res.status(400).json({ error: ['Associated Galaxy not found'] });
      }
    }
    await star.update({ name, spectralType, luminosity, galaxyId });
    const updatedStar = await Star.findByPk(star.id, {
      include: [
        { model: Galaxy, as: 'galaxy' },
        { model: Planet, as: 'planets', through: { attributes: [] } }
      ]
    });
    res.json(updatedStar);
  } catch (error) {
    if (error.name === 'SequelizeValidationError' || error.name === 'SequelizeUniqueConstraintError') {
      return res.status(400).json({ error: error.errors.map(e => e.message) });
    }
    res.status(500).json({ error: error.message });
  }
});

// DELETE star
router.delete('/:id', async (req, res) => {
  try {
    const star = await Star.findByPk(req.params.id);
    if (!star) {
      return res.status(404).json({ error: 'Star not found' });
    }
    await star.destroy();
    res.status(204).end();
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// POST associate planet with star
router.post('/:id/planets/:planetId', async (req, res) => {
  try {
    const star = await Star.findByPk(req.params.id);
    if (!star) {
      return res.status(404).json({ error: 'Star not found' });
    }
    const planet = await Planet.findByPk(req.params.planetId);
    if (!planet) {
      return res.status(404).json({ error: 'Planet not found' });
    }
    await star.addPlanet(planet);
    res.json({ message: `Planet ${planet.name} successfully associated with Star ${star.name}` });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// DELETE remove association of planet from star
router.delete('/:id/planets/:planetId', async (req, res) => {
  try {
    const star = await Star.findByPk(req.params.id);
    if (!star) {
      return res.status(404).json({ error: 'Star not found' });
    }
    const planet = await Planet.findByPk(req.params.planetId);
    if (!planet) {
      return res.status(404).json({ error: 'Planet not found' });
    }
    await star.removePlanet(planet);
    res.json({ message: `Association between Star ${star.name} and Planet ${planet.name} removed` });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
