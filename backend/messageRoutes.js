const express = require('express');
const router = express.Router();
const { getMatches, getMessages, sendMessage } = require('../controllers/messageController');
const auth = require('../middleware/auth');

// All routes are protected
router.use(auth);

router.get('/matches', getMatches);
router.get('/matches/:matchId/messages', getMessages);
router.post('/send', sendMessage);

module.exports = router;