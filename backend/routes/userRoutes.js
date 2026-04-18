const express = require('express');
const {
  updateProfile,
  uploadPhoto,
  deletePhoto,
  getPotentialMatches,
  likeUser,
  dislikeUser
} = require('../controllers/userController');
const { auth } = require('../middleware/auth');
const upload = require('../middleware/upload');

const router = express.Router();

router.use(auth);

router.put('/profile', updateProfile);
router.post('/upload', upload.single('photo'), uploadPhoto);
router.delete('/photos/:filename', deletePhoto);
router.get('/matches/potential', getPotentialMatches);
router.post('/like/:userId', likeUser);
router.post('/dislike/:userId', dislikeUser);

module.exports = router;