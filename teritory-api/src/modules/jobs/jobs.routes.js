const express = require('express');
const router = express.Router();
const jobsController = require('./jobs.controller');
const { authenticate, optionalAuthenticate } = require('../../middleware/authenticate');

router.post('/', authenticate, jobsController.createJob);
router.get('/nearby', optionalAuthenticate, jobsController.getNearbyJobs);
router.get('/my', authenticate, jobsController.getMyJobs);
router.get('/:id', optionalAuthenticate, jobsController.getJobById);
router.post('/:id/apply', authenticate, jobsController.applyToJob);
router.patch('/:id/assign', authenticate, jobsController.assignWorker);
router.patch('/:id/complete', authenticate, jobsController.completeJob);
router.post('/:id/review', authenticate, jobsController.createReview);

module.exports = router;
