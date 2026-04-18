const express = require('express');
const {
  getAllUsers,
  getStats,
  toggleUserStatus,
  deleteUser
} = require('../controllers/adminController');
const { auth, adminAuth } = require('../middleware/auth');

const router = express.Router();

router.use(auth, adminAuth);

router.get('/users', getAllUsers);
router.get('/stats', getStats);
router.patch('/users/:userId/status', toggleUserStatus);
router.delete('/users/:userId', deleteUser);

module.exports = router;