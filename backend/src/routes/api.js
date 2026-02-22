// src/routes/api.js
const express = require('express');
const router = express.Router();

const AuthController = require('../controllers/auth.controller');
const PollController = require('../controllers/poll.controller');
const VoteController = require('../controllers/vote.controller');
const authenticateToken = require('../middlewares/auth.middleware');
const optionalAuth = require('../middlewares/optionalAuth.middleware');

const handlers = {
    'Auth.register': AuthController.register,
    'Auth.login': AuthController.login,
    'Poll.getAll': PollController.getAllPolls,
    'Poll.create': PollController.createPoll,
    'Poll.getById': PollController.getPollById,
    'Poll.getResults': PollController.getResults,
    'Poll.updateStatus': PollController.updateStatus,
    'Poll.delete': PollController.deletePoll,
    'Vote.castVote': VoteController.castVote,
    'Middleware.auth': authenticateToken,
    'Middleware.optional': optionalAuth
};

Object.entries(handlers).forEach(([name, func]) => {
    if (typeof func !== 'function') {
        console.error(`${name} is not a function`);
    }
});

router.post('/auth/register', AuthController.register);
router.post('/auth/login', AuthController.login);

router.get('/polls', optionalAuth, PollController.getAllPolls);
router.post('/polls', authenticateToken, PollController.createPoll);

router.get('/polls/:id', optionalAuth, PollController.getPollById);
router.get('/polls/:id/results', authenticateToken, PollController.getResults);

router.patch('/polls/:id/status', authenticateToken, PollController.updateStatus);
router.delete('/polls/:id', authenticateToken, PollController.deletePoll);

router.post('/polls/:id/vote', optionalAuth, VoteController.castVote);

module.exports = router;