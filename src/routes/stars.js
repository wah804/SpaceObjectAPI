const express = require('express');
const router = express.Router();
const { Star, Galaxy, Planet } = require('../models');
const { uploadImage } = require('../middleware/upload');
const { sendResponse, sendError, wantsHtml } = require('../utils/response');

// GET all stars
router.get('/', async (req, res) => {
  try {
    const stars = await Star.findAll({
      include: [
        { model: Galaxy, as: 'galaxy' },
        { model: Planet, as: 'planets', through: { attributes: [] } }
      ]
    });
    sendResponse(req, res, 200, 'views/stars/index', { 
      stars, 
      activeTab: 'stars' 
    });
  } catch (error) {
    sendError(req, res, 500, 'views/error', error.message);
  }
});

// GET new star form
router.get('/new', async (req, res) => {
  try {
    const galaxies = await Galaxy.findAll();
    sendResponse(req, res, 200, 'views/stars/new', {
      star: {},
      galaxies,
      selectedGalaxyId: req.query.galaxyId ? Number(req.query.galaxyId) : null,
      activeTab: 'stars'
    });
  } catch (error) {
    sendError(req, res, 500, 'views/error', error.message);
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
      return sendError(req, res, 404, 'views/error', 'Star not found');
    }
    
    // Fetch available planets for linking (planets not already associated)
    const allPlanets = await Planet.findAll();
    const associatedPlanetIds = new Set(star.planets.map(p => p.id));
    const availablePlanets = allPlanets.filter(p => !associatedPlanetIds.has(p.id));

    sendResponse(req, res, 200, 'views/stars/show', { 
      star, 
      availablePlanets,
      activeTab: 'stars' 
    });
  } catch (error) {
    sendError(req, res, 500, 'views/error', error.message);
  }
});

// GET edit form
router.get('/:id/edit', async (req, res) => {
  try {
    const star = await Star.findByPk(req.params.id);
    if (!star) {
      return sendError(req, res, 404, 'views/error', 'Star not found');
    }
    const galaxies = await Galaxy.findAll();
    sendResponse(req, res, 200, 'views/stars/edit', { 
      star, 
      galaxies,
      activeTab: 'stars' 
    });
  } catch (error) {
    sendError(req, res, 500, 'views/error', error.message);
  }
});

// Helper for POST creation
const createStarHandler = async (req, res, next) => {
  try {
    const { name, spectralType, luminosity, galaxyId } = req.body;
    
    // Check if galaxy exists first
    const galaxy = await Galaxy.findByPk(galaxyId);
    if (!galaxy) {
      const galaxies = await Galaxy.findAll();
      return sendError(req, res, 400, 'views/stars/new', 'Associated Galaxy not found', { 
        star: req.body, 
        galaxies,
        activeTab: 'stars' 
      });
    }

    const star = await Star.create({ name, spectralType, luminosity: parseFloat(luminosity), galaxyId: Number(galaxyId) });
    
    req.imageId = star.id;
    req.imageModel = 'star';
    req.createdStar = star;
    next();
  } catch (error) {
    const galaxies = await Galaxy.findAll();
    if (error.name === 'SequelizeValidationError' || error.name === 'SequelizeUniqueConstraintError') {
      const messages = error.errors.map(e => e.message);
      return sendError(req, res, 400, 'views/stars/new', messages, { 
        star: req.body, 
        galaxies,
        activeTab: 'stars' 
      });
    }
    sendError(req, res, 500, 'views/error', error.message);
  }
};

// POST create star
router.post('/', createStarHandler, uploadImage, async (req, res) => {
  const createdStar = await Star.findByPk(req.createdStar.id, {
    include: [{ model: Galaxy, as: 'galaxy' }]
  });
  sendResponse(req, res, 201, 'views/stars/show', {
    star: createdStar,
    redirectUrl: `/stars/${createdStar.id}`
  });
});

// Helper for POST/PUT update
const updateStarHandler = async (req, res, next) => {
  try {
    const { name, spectralType, luminosity, galaxyId } = req.body;
    const star = await Star.findByPk(req.params.id);
    if (!star) {
      return sendError(req, res, 404, 'views/error', 'Star not found');
    }
    if (galaxyId) {
      const galaxy = await Galaxy.findByPk(galaxyId);
      if (!galaxy) {
        const galaxies = await Galaxy.findAll();
        return sendError(req, res, 400, 'views/stars/edit', 'Associated Galaxy not found', { 
          star: { id: req.params.id, ...req.body }, 
          galaxies,
          activeTab: 'stars' 
        });
      }
    }
    await star.update({ 
      name, 
      spectralType, 
      luminosity: luminosity ? parseFloat(luminosity) : star.luminosity, 
      galaxyId: galaxyId ? Number(galaxyId) : star.galaxyId 
    });
    
    req.imageId = star.id;
    req.imageModel = 'star';
    req.updatedStar = star;
    next();
  } catch (error) {
    const galaxies = await Galaxy.findAll();
    if (error.name === 'SequelizeValidationError' || error.name === 'SequelizeUniqueConstraintError') {
      const messages = error.errors.map(e => e.message);
      return sendError(req, res, 400, 'views/stars/edit', messages, { 
        star: { id: req.params.id, ...req.body }, 
        galaxies,
        activeTab: 'stars' 
      });
    }
    sendError(req, res, 500, 'views/error', error.message);
  }
};

// PUT/POST update response
const handleStarUpdateResponse = async (req, res) => {
  const updatedStar = await Star.findByPk(req.params.id, {
    include: [
      { model: Galaxy, as: 'galaxy' },
      { model: Planet, as: 'planets', through: { attributes: [] } }
    ]
  });
  sendResponse(req, res, 200, 'views/stars/show', {
    star: updatedStar,
    redirectUrl: `/stars/${req.params.id}`
  });
};

router.put('/:id', updateStarHandler, uploadImage, handleStarUpdateResponse);
router.post('/:id', updateStarHandler, uploadImage, handleStarUpdateResponse);

// Helper for DELETE
const deleteStarHandler = async (req, res) => {
  try {
    const star = await Star.findByPk(req.params.id);
    if (!star) {
      return sendError(req, res, 404, 'views/error', 'Star not found');
    }
    await star.destroy();
    sendResponse(req, res, 200, 'views/stars/index', {
      redirectUrl: '/stars'
    });
  } catch (error) {
    sendError(req, res, 500, 'views/error', error.message);
  }
};

// DELETE star
router.delete('/:id', deleteStarHandler);
router.get('/:id/delete', deleteStarHandler);

// POST link planet association (both REST and Form compatible)
const associatePlanetHandler = async (req, res) => {
  try {
    const star = await Star.findByPk(req.params.id);
    if (!star) {
      return sendError(req, res, 404, 'views/error', 'Star not found');
    }
    const planetId = req.params.planetId || req.body.planetId;
    const planet = await Planet.findByPk(planetId);
    if (!planet) {
      return sendError(req, res, 404, 'views/error', 'Planet not found');
    }
    await star.addPlanet(planet);
    
    sendResponse(req, res, 200, 'views/stars/show', {
      json: { message: `Planet ${planet.name} successfully associated with Star ${star.name}` },
      redirectUrl: `/stars/${star.id}`
    });
  } catch (error) {
    sendError(req, res, 500, 'views/error', error.message);
  }
};

router.post('/:id/planets/:planetId', associatePlanetHandler);
router.post('/:id/associate', associatePlanetHandler);

// DELETE break planet association (both REST and Form compatible)
const removeAssociationHandler = async (req, res) => {
  try {
    const star = await Star.findByPk(req.params.id);
    if (!star) {
      return sendError(req, res, 404, 'views/error', 'Star not found');
    }
    const planetId = req.params.planetId;
    const planet = await Planet.findByPk(planetId);
    if (!planet) {
      return sendError(req, res, 404, 'views/error', 'Planet not found');
    }
    await star.removePlanet(planet);
    
    sendResponse(req, res, 200, 'views/stars/show', {
      json: { message: `Association between Star ${star.name} and Planet ${planet.name} removed` },
      redirectUrl: `/stars/${star.id}`
    });
  } catch (error) {
    sendError(req, res, 500, 'views/error', error.message);
  }
};

router.delete('/:id/planets/:planetId', removeAssociationHandler);
router.get('/:id/planets/:planetId/remove', removeAssociationHandler);

module.exports = router;
