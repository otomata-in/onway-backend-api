const express = require('express');
const router = express.Router();
const workersController = require('./workers.controller');
const { authenticate, optionalAuthenticate } = require('../../middleware/authenticate');

router.post('/register', authenticate, workersController.registerWorker);
router.get('/me', authenticate, workersController.getMyWorkerProfile);
router.patch('/me', authenticate, workersController.updateMyWorkerProfile);
router.get('/nearby', optionalAuthenticate, workersController.getNearbyWorkers);
router.get('/:id', optionalAuthenticate, workersController.getWorkerById);

module.exports = router;
