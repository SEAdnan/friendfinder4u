const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true,
    maxlength: 50
  },
  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    match: [/^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/, 'Please enter a valid email']
  },
  password: {
    type: String,
    required: true,
    minlength: 6,
    select: false // Don't include password in queries by default
  },
  age: {
    type: Number,
    required: true,
    min: 18,
    max: 100
  },
  gender: {
    type: String,
    enum: ['male', 'female', 'other'],
    required: true
  },
  interestedIn: {
    type: [String],
    enum: ['male', 'female', 'other'],
    default: ['male', 'female', 'other']
  },
  description: {
    type: String,
    default: '',
    maxlength: 500
  },
  major: {
    type: String,
    default: '',
    maxlength: 100
  },
  semester: {
    type: String,
    default: '',
    maxlength: 50
  },
  height: {
    type: Number,
    default: 0,
    min: 100,
    max: 250
  },
  photos: [{
    type: String
  }],
  profilePicture: {
    type: String,
    default: ''
  },
  hobbies: [{
    type: String,
    trim: true
  }],
  interests: {
    type: Map,
    of: Number,
    default: {}
  },
  interestScore: {
    type: Number,
    default: 0
  },
  status: {
    type: String,
    enum: ['active', 'inactive', 'suspended', 'banned'],
    default: 'active'
  },
  location: {
    type: {
      type: String,
      enum: ['Point'],
      default: 'Point'
    },
    coordinates: {
      type: [Number],
      default: [0, 0]
    }
  },
  matches: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }],
  likes: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }],
  dislikes: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }],
  lastActive: {
    type: Date,
    default: Date.now
  },
  isVerified: {
    type: Boolean,
    default: false
  },
  verificationToken: String,
  resetPasswordToken: String,
  resetPasswordExpires: Date
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Create index for geospatial queries
userSchema.index({ location: '2dsphere' });
userSchema.index({ email: 1 });
userSchema.index({ status: 1 });
userSchema.index({ lastActive: -1 });

// Virtual for photo URLs
userSchema.virtual('photoURLs').get(function () {
  if (!this.photos || this.photos.length === 0) {
    return this.profilePicture ? [this.profilePicture] : [];
  }
  
  return this.photos.map(photo => {
    // Handle both full URLs and filenames
    if (photo.startsWith('http')) {
      return photo;
    }
    return `${process.env.BASE_URL || 'http://localhost:5000'}/uploads/${photo}`;
  });
});

// Virtual for profile picture URL
userSchema.virtual('profilePictureURL').get(function () {
  if (!this.profilePicture) return '';
  
  if (this.profilePicture.startsWith('http')) {
    return this.profilePicture;
  }
  return `${process.env.BASE_URL || 'http://localhost:5000'}/uploads/${this.profilePicture}`;
});

// Hash password before saving
userSchema.pre('save', async function(next) {
  if (!this.isModified('password')) return next();
  
  try {
    const salt = await bcrypt.genSalt(12);
    this.password = await bcrypt.hash(this.password, salt);
    next();
  } catch (error) {
    next(error);
  }
});

// Compare password method
userSchema.methods.comparePassword = async function(candidatePassword) {
  return await bcrypt.compare(candidatePassword, this.password);
};

// Update last active timestamp
userSchema.methods.updateLastActive = function() {
  this.lastActive = new Date();
  return this.save({ validateBeforeSave: false });
};

// Check if user is active
userSchema.virtual('isActive').get(function() {
  return this.status === 'active';
});

// Get basic user info (for public profiles)
userSchema.methods.getPublicProfile = function() {
  return {
    _id: this._id,
    name: this.name,
    age: this.age,
    gender: this.gender,
    description: this.description,
    major: this.major,
    semester: this.semester,
    height: this.height,
    photoURLs: this.photoURLs,
    profilePictureURL: this.profilePictureURL,
    hobbies: this.hobbies,
    lastActive: this.lastActive,
    isVerified: this.isVerified
  };
};

module.exports = mongoose.model('User', userSchema);