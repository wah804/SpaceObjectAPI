const express = require('express');
const router = express.Router();
const { Planet, Star, Galaxy } = require('../models');
const { uploadImage } = require('../middleware/upload');
const { sendResponse, sendError, wantsHtml } = require('../utils/response');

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
    sendResponse(req, res, 200, 'views/planets/index', { 
      planets, 
      activeTab: 'planets' 
    });
  } catch (error) {
    sendError(req, res, 500, 'views/error', error.message);
  }
});

// GET new planet form
router.get('/new', (req, res) => {
  sendResponse(req, res, 200, 'views/planets/new', { 
    planet: {}, 
    activeTab: 'planets' 
  });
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
      return sendError(req, res, 404, 'views/error', 'Planet not found');
    }
    
    sendResponse(req, res, 200, 'views/planets/show', { 
      planet, 
      activeTab: 'planets' 
    });
  } catch (error) {
    sendError(req, res, 500, 'views/error', error.message);
  }
});

// GET edit form
router.get('/:id/edit', async (req, res) => {
  try {
    const planet = await Planet.findByPk(req.params.id);
    if (!planet) {
      return sendError(req, res, 404, 'views/error', 'Planet not found');
    }
    sendResponse(req, res, 200, 'views/planets/edit', { 
      planet, 
      activeTab: 'planets' 
    });
  } catch (error) {
    sendError(req, res, 500, 'views/error', error.message);
  }
});

// Helper for POST creation
const createPlanetHandler = async (req, res, next) => {
  try {
    const { name, type, mass } = req.body;
    const planet = await Planet.create({ name, type, mass: parseFloat(mass) });
    
    req.imageId = planet.id;
    req.imageModel = 'planet';
    req.createdPlanet = planet;
    next();
  } catch (error) {
    if (error.name === 'SequelizeValidationError' || error.name === 'SequelizeUniqueConstraintError') {
      const messages = error.errors.map(e => e.message);
      return sendError(req, res, 400, 'views/planets/new', messages, { planet: req.body, activeTab: 'planets' });
    }
    sendError(req, res, 500, 'views/error', error.message);
  }
};

// POST create planet
router.post('/', createPlanetHandler, uploadImage, (req, res) => {
  const planet = req.createdPlanet;
  sendResponse(req, res, 201, 'views/planets/show', {
    planet,
    redirectUrl: `/planets/${planet.id}`
  });
});

// Helper for POST/PUT update
const updatePlanetHandler = async (req, res, next) => {
  try {
    const { name, type, mass } = req.body;
    const planet = await Planet.findByPk(req.params.id);
    if (!planet) {
      return sendError(req, res, 404, 'views/error', 'Planet not found');
    }
    await planet.update({ name, type, mass: mass ? parseFloat(mass) : planet.mass });
    
    req.imageId = planet.id;
    req.imageModel = 'planet';
    req.updatedPlanet = planet;
    next();
  } catch (error) {
    if (error.name === 'SequelizeValidationError' || error.name === 'SequelizeUniqueConstraintError') {
      const messages = error.errors.map(e => e.message);
      return sendError(req, res, 400, 'views/planets/edit', messages, { 
        planet: { id: req.params.id, ...req.body }, 
        activeTab: 'planets' 
      });
    }
    sendError(req, res, 500, 'views/error', error.message);
  }
};

// PUT/POST update response
const handlePlanetUpdateResponse = async (req, res) => {
  const updatedPlanet = await Planet.findByPk(req.params.id, {
    include: [
      { 
        model: Star, 
        as: 'stars',
        through: { attributes: [] },
        include: [{ model: Galaxy, as: 'galaxy' }]
      }
    ]
  });
  sendResponse(req, res, 200, 'views/planets/show', {
    planet: updatedPlanet,
    redirectUrl: `/planets/${req.params.id}`
  });
};

router.put('/:id', updatePlanetHandler, uploadImage, handlePlanetUpdateResponse);
router.post('/:id', updatePlanetHandler, uploadImage, handlePlanetUpdateResponse);

// Helper for DELETE
const deletePlanetHandler = async (req, res) => {
  try {
    const planet = await Planet.findByPk(req.params.id);
    if (!planet) {
      return sendError(req, res, 404, 'views/error', 'Planet not found');
    }
    await planet.destroy();
    sendResponse(req, res, 200, 'views/planets/index', {
      redirectUrl: '/planets'
    });
  } catch (error) {
    sendError(req, res, 500, 'views/error', error.message);
  }
};

// DELETE planet
router.delete('/:id', deletePlanetHandler);
router.get('/:id/delete', deletePlanetHandler);

module.exports = router;
