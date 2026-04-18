const User = require('../models/User');
const Match = require('../models/Match');
const fs = require('fs');
const path = require('path');

// Update user profile
exports.updateProfile = async (req, res) => {
  try {
    const { description, major, semester, height, hobbies } = req.body;

    // Calculate interest score
    let interestScore = 0;
    if (hobbies && typeof hobbies === 'object') {
      interestScore = Object.values(hobbies).reduce(
        (sum, score) => sum + parseInt(score, 10),
        0
      );
    }

    const updateData = {
      description,
      major,
      semester,
      height,
      hobbies,
      interestScore,
    };

    const user = await User.findByIdAndUpdate(
      req.user.id,
      { $set: updateData },
      { new: true, runValidators: true }
    ).select('-password');

    res.json(user);
  } catch (error) {
    res
      .status(500)
      .json({ message: 'Server error', error: error.message });
  }
};

// Upload profile photo
exports.uploadPhoto = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'No file uploaded' });
    }

    const user = await User.findById(req.user.id);
    user.photos.push(req.file.filename);

    // Limit to 6 photos
    if (user.photos.length > 6) {
      user.photos = user.photos.slice(-6);
    }

    await user.save();

    res.json({ photo: req.file.filename });
  } catch (error) {
    res
      .status(500)
      .json({ message: 'Server error', error: error.message });
  }
};

// Delete profile photo
exports.deletePhoto = async (req, res) => {
  try {
    const { filename } = req.params;

    const user = await User.findById(req.user.id);
    const photoIndex = user.photos.indexOf(filename);

    if (photoIndex === -1) {
      return res.status(404).json({ message: 'Photo not found' });
    }

    // Remove from array
    user.photos.splice(photoIndex, 1);
    await user.save();

    // Delete file from filesystem
    const filePath = path.join(__dirname, '../uploads', filename);
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }

    res.json({ message: 'Photo deleted successfully' });
  } catch (error) {
    res
      .status(500)
      .json({ message: 'Server error', error: error.message });
  }
};

// Get potential matches
exports.getPotentialMatches = async (req, res) => {
  try {
    const currentUser = await User.findById(req.user.id);

    const potentialMatches = await User.find({
      _id: { $ne: currentUser._id },
      status: 'active',
      interestScore: {
        $gte: currentUser.interestScore - 10,
        $lte: currentUser.interestScore + 10,
      },
      $and: [
        { _id: { $nin: currentUser.likes } },
        { _id: { $nin: currentUser.dislikes } },
      ],
    }).select(
      'name age description major semester height photos hobbies interestScore'
    );

    res.json(potentialMatches);
  } catch (error) {
    res
      .status(500)
      .json({ message: 'Server error', error: error.message });
  }
};

// Like a user
exports.likeUser = async (req, res) => {
  try {
    const { userId } = req.params;
    const currentUser = await User.findById(req.user.id);
    const targetUser = await User.findById(userId);

    if (!targetUser) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Prevent duplicate likes
    if (!currentUser.likes.includes(userId)) {
      currentUser.likes.push(userId);
      await currentUser.save();
    }

    let isMatch = false;

    // If target already liked current user → it's a match
    if (targetUser.likes.includes(currentUser._id)) {
      isMatch = true;

      // Create a match entry
      const match = new Match({
        users: [currentUser._id, targetUser._id],
      });
      await match.save();

      // Add to both users' matches if not already there
      if (!currentUser.matches.includes(targetUser._id)) {
        currentUser.matches.push(targetUser._id);
      }
      if (!targetUser.matches.includes(currentUser._id)) {
        targetUser.matches.push(currentUser._id);
      }

      await currentUser.save();
      await targetUser.save();
    }

    res.json({ isMatch, matchedUser: isMatch ? targetUser : null });
  } catch (error) {
    res
      .status(500)
      .json({ message: 'Server error', error: error.message });
  }
};

// Dislike a user
exports.dislikeUser = async (req, res) => {
  try {
    const { userId } = req.params;
    const currentUser = await User.findById(req.user.id);
    const targetUser = await User.findById(userId);

    if (!targetUser) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Prevent duplicate dislikes
    if (!currentUser.dislikes.includes(userId)) {
      currentUser.dislikes.push(userId);
      await currentUser.save();
    }

    res.json({ message: 'User disliked' });
  } catch (error) {
    res
      .status(500)
      .json({ message: 'Server error', error: error.message });
  }
};
