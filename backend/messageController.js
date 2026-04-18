const Message = require('../models/Message');
const Match = require('../models/Match');
const User = require('../models/User');

// Get all matches for a user with last message
exports.getMatches = async (req, res) => {
  try {
    const userId = req.user.id;
    
    // Find all matches where the user is involved
    const matches = await Match.find({ 
      users: userId, 
      status: 'matched' 
    })
    .populate('users', 'name photos')
    .sort({ updatedAt: -1 });
    
    // Get last message for each match
    const matchesWithLastMessage = await Promise.all(
      matches.map(async (match) => {
        const lastMessage = await Message.findOne({ 
          matchId: match._id 
        })
        .sort({ createdAt: -1 })
        .select('content createdAt');
        
        return {
          _id: match._id,
          users: match.users.filter(user => user._id.toString() !== userId),
          lastMessage: lastMessage || null,
          matchedAt: match.createdAt
        };
      })
    );
    
    res.json(matchesWithLastMessage);
  } catch (error) {
    console.error('Error fetching matches:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// Get all messages for a specific match
exports.getMessages = async (req, res) => {
  try {
    const { matchId } = req.params;
    const userId = req.user.id;
    
    // Verify user is part of this match
    const match = await Match.findOne({
      _id: matchId,
      users: userId,
      status: 'matched'
    });
    
    if (!match) {
      return res.status(404).json({ message: 'Match not found' });
    }
    
    const messages = await Message.find({ matchId })
      .populate('sender', 'name')
      .sort({ createdAt: 1 });
    
    // Mark messages as read if they're from the other user
    await Message.updateMany(
      { 
        matchId, 
        sender: { $ne: userId }, 
        read: false 
      },
      { read: true }
    );
    
    res.json(messages);
  } catch (error) {
    console.error('Error fetching messages:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// Send a message (this will be handled via socket in real-time)
exports.sendMessage = async (req, res) => {
  try {
    const { matchId, content } = req.body;
    const senderId = req.user.id;
    
    // Verify user is part of this match
    const match = await Match.findOne({
      _id: matchId,
      users: senderId,
      status: 'matched'
    });
    
    if (!match) {
      return res.status(404).json({ message: 'Match not found' });
    }
    
    // Create new message
    const message = new Message({
      matchId,
      sender: senderId,
      content
    });
    
    await message.save();
    
    // Populate sender info for response
    await message.populate('sender', 'name');
    
    // Update match's updatedAt to move it to top of list
    match.updatedAt = new Date();
    await match.save();
    
    res.status(201).json(message);
  } catch (error) {
    console.error('Error sending message:', error);
    res.status(500).json({ message: 'Server error' });
  }
};