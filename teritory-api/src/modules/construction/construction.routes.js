const express = require('express');
const router = express.Router();
const constructionController = require('./construction.controller');
const { authenticate, optionalAuthenticate } = require('../../middleware/authenticate');

// Providers
router.post('/providers/register', authenticate, constructionController.registerProvider);
router.post('/providers', authenticate, constructionController.registerProvider);
router.get('/providers/me', authenticate, constructionController.getMyProvider);
router.get('/providers/nearby', optionalAuthenticate, constructionController.getNearbyProviders);
router.get('/providers', optionalAuthenticate, constructionController.getNearbyProviders);
router.get('/providers/:id', optionalAuthenticate, constructionController.getProviderById);

// Equipment & Materials
router.post('/equipment', authenticate, constructionController.addEquipment);
router.get('/equipment/nearby', optionalAuthenticate, constructionController.getNearbyEquipment);
router.get('/equipment', optionalAuthenticate, constructionController.getNearbyEquipment);
router.delete('/equipment/:id', authenticate, constructionController.deleteEquipment);
router.post('/materials', authenticate, constructionController.addMaterial);
router.get('/materials/nearby', optionalAuthenticate, constructionController.getNearbyMaterials);
router.get('/materials', optionalAuthenticate, constructionController.getNearbyMaterials);
router.delete('/materials/:id', authenticate, constructionController.deleteMaterial);

// Requirements & Quotes (supports both /requirements/* and /posts/* paths)
router.post('/requirements', authenticate, constructionController.createRequirement);
router.post('/posts', authenticate, constructionController.createRequirement);
router.get('/requirements/nearby', optionalAuthenticate, constructionController.getNearbyRequirements);
router.get('/posts', optionalAuthenticate, constructionController.getNearbyRequirements);
router.get('/requirements/my', authenticate, constructionController.getMyRequirements);
router.get('/requirements/:id', optionalAuthenticate, constructionController.getRequirementById);
router.get('/posts/:id', optionalAuthenticate, constructionController.getRequirementById);
router.post('/requirements/:id/quote', authenticate, constructionController.submitQuote);
router.post('/posts/:id/quotes', authenticate, constructionController.submitQuote);
router.patch('/quotes/:quoteId/accept', authenticate, constructionController.acceptQuote);
router.post('/posts/:postId/quotes/:quoteId/accept', authenticate, constructionController.acceptQuote);

// Project Tracker
router.post('/projects', authenticate, constructionController.createProject);
router.get('/projects/my', authenticate, constructionController.getMyProjects);
router.get('/projects', authenticate, constructionController.getMyProjects);
router.get('/projects/:id', authenticate, constructionController.getProjectById);
router.patch('/projects/:id', authenticate, constructionController.updateProject);
router.post('/projects/:id/milestones', authenticate, constructionController.addMilestone);
router.patch('/projects/:id/milestones/:milestoneId', authenticate, constructionController.updateMilestone);
router.post('/projects/:id/expenses', authenticate, constructionController.addExpense);
router.delete('/projects/:id/expenses/:expenseId', authenticate, constructionController.deleteExpense);

module.exports = router;
