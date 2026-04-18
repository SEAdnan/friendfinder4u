const Message = require('../models/Message');
const Match = require('../models/Match');

// Get all matches with last message
exports.getMatches = async (req, res) => {
  try {
    const userId = req.user._id;

    const matches = await Match.find({ users: userId, status: 'matched' })
      .populate('users', 'name profilePicture photos')
      .populate({
        path: 'lastMessage',
        populate: { path: 'sender', select: 'name profilePicture' }
      })
      .sort({ updatedAt: -1 });

    // Filter out current user and format response
    const formattedMatches = matches.map(match => {
      const otherUser = match.users.find(user => user._id.toString() !== userId.toString());
      
      return {
        _id: match._id,
        user: otherUser,
        lastMessage: match.lastMessage,
        unreadCount: match.unreadCount || 0,
        updatedAt: match.updatedAt,
        createdAt: match.createdAt
      };
    });

    res.json(formattedMatches);
  } catch (error) {
    console.error('Error fetching matches:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// Get messages for a match
exports.getMessages = async (req, res) => {
  try {
    const { matchId } = req.params;
    const userId = req.user._id;

    const match = await Match.findOne({ 
      _id: matchId, 
      users: userId 
    });
    
    if (!match) {
      return res.status(404).json({ message: 'Match not found' });
    }

    const messages = await Message.find({ matchId })
      .populate('sender', 'name profilePicture photos')
      .sort({ createdAt: 1 });

    // Mark unread messages as read
    await Message.updateMany(
      { 
        matchId, 
        sender: { $ne: userId }, 
        read: false 
      },
      { read: true, readAt: new Date() }
    );

    // Reset unread count for this match
    await Match.findByIdAndUpdate(matchId, { 
      $set: { unreadCount: 0 } 
    });

    res.json(messages);
  } catch (error) {
    console.error('Error fetching messages:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// Send a message
exports.sendMessage = async (req, res) => {
  try {
    const { matchId } = req.params;
    const { content } = req.body;
    const senderId = req.user._id;

    if (!content || content.trim() === '') {
      return res.status(400).json({ message: 'Message content is required' });
    }

    const match = await Match.findOne({ 
      _id: matchId, 
      users: senderId 
    });
    
    if (!match) {
      return res.status(404).json({ message: 'Match not found' });
    }

    const message = new Message({
      matchId,
      sender: senderId,
      content: content.trim()
    });

    await message.save();
    await message.populate('sender', 'name profilePicture photos');

    // Update match last message and increment unread count
    const recipientId = match.users.find(id => id.toString() !== senderId.toString());
    
    await Match.findByIdAndUpdate(matchId, {
      lastMessage: message._id,
      lastMessageAt: new Date(),
      $inc: { unreadCount: 1 }
    });

    // Get io instance from app settings (set in server.js)
    const io = req.app.get('io');
    
    if (io) {
      // Emit to all users in this match
      io.to(matchId).emit('new-message', message);
      
      // Send notification to recipient
      io.to(recipientId.toString()).emit('message-notification', {
        matchId,
        message: message.content,
        sender: message.sender.name,
        senderId: message.sender._id
      });
    }

    res.status(201).json(message);
  } catch (error) {
    console.error('Error sending message:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// Get specific match details
exports.getMatchDetails = async (req, res) => {
  try {
    const { matchId } = req.params;
    const userId = req.user._id;

    const match = await Match.findOne({ _id: matchId, users: userId })
      .populate('users', 'name profilePicture photos age bio')
      .populate({
        path: 'lastMessage',
        populate: { path: 'sender', select: 'name profilePicture' }
      });

    if (!match) {
      return res.status(404).json({ message: 'Match not found' });
    }

    const otherUser = match.users.find(user => user._id.toString() !== userId.toString());
    
    const matchDetails = {
      _id: match._id,
      user: otherUser,
      lastMessage: match.lastMessage,
      unreadCount: match.unreadCount || 0,
      createdAt: match.createdAt,
      updatedAt: match.updatedAt
    };

    res.json(matchDetails);
  } catch (error) {
    console.error('Error fetching match details:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};