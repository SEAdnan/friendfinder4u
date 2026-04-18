const express = require('express');
const {
  getMatches,
  getMessages,
  sendMessage,
  getMatchDetails
} = require('../controllers/messageController');
const { auth } = require('../middleware/auth');

const router = express.Router();

// All routes require authentication
router.use(auth);

router.get('/matches', getMatches);
router.get('/matches/:matchId', getMatchDetails); // Added route for specific match details
router.get('/matches/:matchId/messages', getMessages);
router.post('/matches/:matchId/messages', sendMessage);

module.exports = router;
router.get('/matches/:matchId', getMatchDetails);