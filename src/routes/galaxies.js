const express = require('express');
const router = express.Router();
const { Galaxy, Star } = require('../models');
const { uploadImage } = require('../middleware/upload');
const { sendResponse, sendError, wantsHtml } = require('../utils/response');

// GET all galaxies
router.get('/', async (req, res) => {
  try {
    const includeStars = req.query.include === 'stars' || wantsHtml(req);
    const options = includeStars ? { include: [{ model: Star, as: 'stars' }] } : {};
    const galaxies = await Galaxy.findAll(options);
    
    sendResponse(req, res, 200, 'views/galaxies/index', { 
      galaxies, 
      activeTab: 'galaxies' 
    });
  } catch (error) {
    sendError(req, res, 500, 'views/error', error.message);
  }
});

// GET new galaxy form
router.get('/new', (req, res) => {
  sendResponse(req, res, 200, 'views/galaxies/new', { 
    galaxy: {}, 
    activeTab: 'galaxies' 
  });
});

// GET galaxy by ID
router.get('/:id', async (req, res) => {
  try {
    const galaxy = await Galaxy.findByPk(req.params.id, {
      include: [{ model: Star, as: 'stars' }]
    });
    if (!galaxy) {
      return sendError(req, res, 404, 'views/error', 'Galaxy not found');
    }
    
    sendResponse(req, res, 200, 'views/galaxies/show', { 
      galaxy, 
      activeTab: 'galaxies' 
    });
  } catch (error) {
    sendError(req, res, 500, 'views/error', error.message);
  }
});

// GET edit form
router.get('/:id/edit', async (req, res) => {
  try {
    const galaxy = await Galaxy.findByPk(req.params.id);
    if (!galaxy) {
      return sendError(req, res, 404, 'views/error', 'Galaxy not found');
    }
    sendResponse(req, res, 200, 'views/galaxies/edit', { 
      galaxy, 
      activeTab: 'galaxies' 
    });
  } catch (error) {
    sendError(req, res, 500, 'views/error', error.message);
  }
});

// Helper for POST creation
const createGalaxyHandler = async (req, res, next) => {
  try {
    const { name, type, distanceLightYears } = req.body;
    const galaxy = await Galaxy.create({ name, type, distanceLightYears });
    
    req.imageId = galaxy.id;
    req.imageModel = 'galaxy';
    req.createdGalaxy = galaxy; // Save for response after middleware
    next();
  } catch (error) {
    if (error.name === 'SequelizeValidationError' || error.name === 'SequelizeUniqueConstraintError') {
      const messages = error.errors.map(e => e.message);
      return sendError(req, res, 400, 'views/galaxies/new', messages, { galaxy: req.body, activeTab: 'galaxies' });
    }
    sendError(req, res, 500, 'views/error', error.message);
  }
};

// POST create galaxy
router.post('/', createGalaxyHandler, uploadImage, (req, res) => {
  const galaxy = req.createdGalaxy;
  sendResponse(req, res, 201, 'views/galaxies/show', {
    galaxy,
    redirectUrl: `/galaxies/${galaxy.id}`
  });
});

// Helper for PUT/POST update
const updateGalaxyHandler = async (req, res, next) => {
  try {
    const { name, type, distanceLightYears } = req.body;
    const galaxy = await Galaxy.findByPk(req.params.id);
    if (!galaxy) {
      return sendError(req, res, 404, 'views/error', 'Galaxy not found');
    }
    await galaxy.update({ name, type, distanceLightYears });
    
    req.imageId = galaxy.id;
    req.imageModel = 'galaxy';
    req.updatedGalaxy = galaxy;
    next();
  } catch (error) {
    if (error.name === 'SequelizeValidationError' || error.name === 'SequelizeUniqueConstraintError') {
      const messages = error.errors.map(e => e.message);
      return sendError(req, res, 400, 'views/galaxies/edit', messages, { 
        galaxy: { id: req.params.id, ...req.body }, 
        activeTab: 'galaxies' 
      });
    }
    sendError(req, res, 500, 'views/error', error.message);
  }
};

// PUT/POST update galaxy
const handleUpdateResponse = async (req, res) => {
  const updatedGalaxy = await Galaxy.findByPk(req.params.id, {
    include: [{ model: Star, as: 'stars' }]
  });
  sendResponse(req, res, 200, 'views/galaxies/show', {
    galaxy: updatedGalaxy,
    redirectUrl: `/galaxies/${req.params.id}`
  });
};

router.put('/:id', updateGalaxyHandler, uploadImage, handleUpdateResponse);
router.post('/:id', updateGalaxyHandler, uploadImage, handleUpdateResponse);

// Helper for DELETE
const deleteGalaxyHandler = async (req, res) => {
  try {
    const galaxy = await Galaxy.findByPk(req.params.id);
    if (!galaxy) {
      return sendError(req, res, 404, 'views/error', 'Galaxy not found');
    }
    await galaxy.destroy();
    sendResponse(req, res, 200, 'views/galaxies/index', {
      redirectUrl: '/galaxies'
    });
  } catch (error) {
    sendError(req, res, 500, 'views/error', error.message);
  }
};

// DELETE galaxy
router.delete('/:id', deleteGalaxyHandler);
router.get('/:id/delete', deleteGalaxyHandler);

module.exports = router;
