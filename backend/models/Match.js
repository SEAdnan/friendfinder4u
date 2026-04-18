const mongoose = require('mongoose');

const matchSchema = new mongoose.Schema({
  users: [{ 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'User', 
    required: true 
  }],
  status: { 
    type: String, 
    enum: ['pending', 'matched', 'rejected'], 
    default: 'pending' 
  },
  lastMessage: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'Message' 
  },
  lastMessageAt: {
    type: Date,
    default: Date.now
  },
  unreadCount: {
    type: Number,
    default: 0
  },
  matchedAt: { 
    type: Date, 
    default: Date.now 
  }
}, { 
  timestamps: true,
  toJSON: { virtuals: true }, // Enable virtuals in JSON output
  toObject: { virtuals: true } // Enable virtuals when converting to objects
});

// Virtual for last message details
matchSchema.virtual('lastMessageDetails', {
  ref: 'Message',
  localField: 'lastMessage',
  foreignField: '_id',
  justOne: true,
});

// Index for better performance
matchSchema.index({ users: 1 });
matchSchema.index({ status: 1 });
matchSchema.index({ updatedAt: -1 });

module.exports = mongoose.model('Match', matchSchema);