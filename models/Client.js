const mongoose = require('mongoose');
const validator = require('validator');

const clientSchema = new mongoose.Schema({
  // Business Information
  businessName: {
    type: String,
    required: [true, 'Business name is required'],
    trim: true,
    maxlength: [100, 'Business name cannot exceed 100 characters']
  },

  businessType: {
    type: String,
    required: [true, 'Business type is required'],
    enum: ['sole_proprietor', 'partnership', 'llc', 'corporation', 'non_profit', 'other']
  },

  registrationNumber: {
    type: String,
    trim: true,
    sparse: true
  },

  taxId: {
    type: String,
    trim: true,
    sparse: true
  },

  // Contact Information
  contactPerson: {
    firstName: {
      type: String,
      required: [true, 'First name is required'],
      trim: true
    },
    lastName: {
      type: String,
      required: [true, 'Last name is required'],
      trim: true
    },
    position: {
      type: String,
      trim: true
    }
  },

  email: {
    type: String,
    required: [true, 'Email is required'],
    unique: true,
    lowercase: true,
    validate: [validator.isEmail, 'Please provide a valid email']
  },

  phone: {
    type: String,
    required: [true, 'Phone number is required'],
    validate: {
      validator: function(v) {
        return /^\+?[\d\s\-()]+$/.test(v);
      },
      message: 'Please provide a valid phone number'
    }
  },

  alternatePhone: {
    type: String,
    validate: {
      validator: function(v) {
        return !v || /^\+?[\d\s\-()]+$/.test(v);
      },
      message: 'Please provide a valid phone number'
    }
  },

  // Address Information
  address: {
    street: {
      type: String,
      required: [true, 'Street address is required']
    },
    city: {
      type: String,
      required: [true, 'City is required']
    },
    state: {
      type: String,
      required: [true, 'State is required']
    },
    zipCode: {
      type: String,
      required: [true, 'ZIP code is required']
    },
    country: {
      type: String,
      required: [true, 'Country is required'],
      default: 'USA'
    }
  },

  // Bank Information (for settlements)
  bankDetails: {
    bankName: {
      type: String,
      trim: true
    },
    accountNumber: {
      type: String,
      trim: true
    },
    routingNumber: {
      type: String,
      trim: true
    },
    accountType: {
      type: String,
      enum: ['checking', 'savings', ''],
      default: ''
    }
  },

  // Business Details
  website: {
    type: String,
    validate: {
      validator: function(v) {
        return !v || validator.isURL(v);
      },
      message: 'Please provide a valid URL'
    }
  },

  industryType: {
    type: String,
    enum: ['retail', 'ecommerce', 'services', 'healthcare', 'education', 'hospitality', 'technology', 'other']
  },

  monthlyVolume: {
    type: Number,
    min: 0
  },

  averageTransactionAmount: {
    type: Number,
    min: 0
  },

  // Status and Metadata
  status: {
    type: String,
    enum: ['pending', 'active', 'suspended', 'inactive'],
    default: 'pending'
  },

  notes: {
    type: String,
    maxlength: [500, 'Notes cannot exceed 500 characters']
  },

  // API Credentials (generated after approval)
  apiKey: {
    type: String,
    unique: true,
    sparse: true
  },

  apiSecret: {
    type: String,
    select: false  // Don't return in queries by default
  },

  createdAt: {
    type: Date,
    default: Date.now
  },

  updatedAt: {
    type: Date,
    default: Date.now
  }
});

// Update the updatedAt timestamp before saving
clientSchema.pre('save', function(next) {
  this.updatedAt = Date.now();
  next();
});

// Index for faster queries
clientSchema.index({ email: 1 });
clientSchema.index({ status: 1 });
clientSchema.index({ createdAt: -1 });

const Client = mongoose.model('Client', clientSchema);

module.exports = Client;
