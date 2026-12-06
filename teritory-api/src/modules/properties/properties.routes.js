const express = require('express');
const router = express.Router();
const propertiesController = require('./properties.controller');
const { authenticate, optionalAuthenticate } = require('../../middleware/authenticate');

router.get('/', optionalAuthenticate, propertiesController.exploreProperties);
router.get('/explore', optionalAuthenticate, propertiesController.exploreProperties);
router.get('/nearby', optionalAuthenticate, propertiesController.exploreProperties);
router.get('/my', authenticate, propertiesController.getMyProperties);
router.get('/saved', authenticate, propertiesController.getSavedProperties);
router.get('/inquiries', authenticate, propertiesController.getMyInquiries);
router.get('/agents/me', authenticate, propertiesController.getMyAgentProfile);
router.get('/agents', optionalAuthenticate, propertiesController.listAgents);
router.post('/agents/register', authenticate, propertiesController.registerAgent);
router.get('/market-stats', optionalAuthenticate, propertiesController.getMarketStats);
router.get('/stats', optionalAuthenticate, propertiesController.getMarketStats);

router.post('/', authenticate, propertiesController.createProperty);
router.get('/:id', optionalAuthenticate, propertiesController.getPropertyById);
router.patch('/:id', authenticate, propertiesController.updateProperty);
router.delete('/:id', authenticate, propertiesController.deleteProperty);
router.post('/:id/save', authenticate, propertiesController.toggleSaveProperty);
router.post('/:id/inquiry', authenticate, propertiesController.createPropertyInquiry);

module.exports = router;
