const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const Booking = sequelize.define('Booking', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true
  },
  bookingReference: {
    type: DataTypes.STRING(20),
    unique: true,
    allowNull: false,
    field: 'booking_reference'
  },
  userId: {
    type: DataTypes.UUID,
    allowNull: false,
    field: 'user_id'
  },
  propertyId: {
    type: DataTypes.UUID,
    allowNull: false,
    field: 'property_id'
  },
  roomId: {
    type: DataTypes.UUID,
    allowNull: false,
    field: 'room_id'
  },

  // Booking Details
  checkInDate: {
    type: DataTypes.DATEONLY,
    allowNull: false,
    field: 'check_in_date'
  },
  checkInTime: {
    type: DataTypes.TIME,
    field: 'check_in_time'
  },
  checkOutDate: {
    type: DataTypes.DATEONLY,
    allowNull: false,
    field: 'check_out_date'
  },
  checkOutTime: {
    type: DataTypes.TIME,
    field: 'check_out_time'
  },
  actualCheckInTimestamp: {
    type: DataTypes.DATE,
    field: 'actual_check_in_timestamp'
  },
  actualCheckOutTimestamp: {
    type: DataTypes.DATE,
    field: 'actual_check_out_timestamp'
  },

  // Guest Information
  numberOfGuests: {
    type: DataTypes.INTEGER,
    allowNull: false,
    field: 'number_of_guests'
  },
  guestDetails: {
    type: DataTypes.JSONB,
    field: 'guest_details'
  },
  primaryGuestName: {
    type: DataTypes.STRING(255),
    field: 'primary_guest_name'
  },
  primaryGuestPhone: {
    type: DataTypes.STRING(20),
    field: 'primary_guest_phone'
  },
  primaryGuestEmail: {
    type: DataTypes.STRING(255),
    field: 'primary_guest_email'
  },

  // Additional Details
  specialRequests: {
    type: DataTypes.TEXT,
    field: 'special_requests'
  },
  purposeOfStay: {
    type: DataTypes.STRING(100),
    field: 'purpose_of_stay'
  },
  vehicleDetails: {
    type: DataTypes.JSONB,
    field: 'vehicle_details'
  },

  // Pricing
  baseAmount: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: false,
    field: 'base_amount'
  },
  discountAmount: {
    type: DataTypes.DECIMAL(10, 2),
    defaultValue: 0,
    field: 'discount_amount'
  },
  taxAmount: {
    type: DataTypes.DECIMAL(10, 2),
    defaultValue: 0,
    field: 'tax_amount'
  },
  serviceCharge: {
    type: DataTypes.DECIMAL(10, 2),
    defaultValue: 0,
    field: 'service_charge'
  },
  securityDeposit: {
    type: DataTypes.DECIMAL(10, 2),
    defaultValue: 0,
    field: 'security_deposit'
  },
  totalAmount: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: false,
    field: 'total_amount'
  },

  // Status
  status: {
    type: DataTypes.ENUM(
      'pending',
      'confirmed',
      'checked_in',
      'checked_out',
      'completed',
      'cancelled',
      'no_show'
    ),
    defaultValue: 'pending',
    allowNull: false
  },
  bookingSource: {
    type: DataTypes.STRING(50),
    field: 'booking_source'
  },

  // Timestamps
  confirmedAt: {
    type: DataTypes.DATE,
    field: 'confirmed_at'
  },
  cancelledAt: {
    type: DataTypes.DATE,
    field: 'cancelled_at'
  },
  cancellationReason: {
    type: DataTypes.TEXT,
    field: 'cancellation_reason'
  },

  // Flags
  isGroupBooking: {
    type: DataTypes.BOOLEAN,
    defaultValue: false,
    field: 'is_group_booking'
  },
  requiresInvoice: {
    type: DataTypes.BOOLEAN,
    defaultValue: true,
    field: 'requires_invoice'
  },
  termsAccepted: {
    type: DataTypes.BOOLEAN,
    defaultValue: false,
    field: 'terms_accepted'
  },

  // Metadata
  metadata: {
    type: DataTypes.JSONB
  }
}, {
  tableName: 'bookings',
  timestamps: true,
  createdAt: 'created_at',
  updatedAt: 'updated_at'
});

// Instance methods
Booking.prototype.generateBookingReference = function() {
  const timestamp = Date.now().toString(36).toUpperCase();
  const random = Math.random().toString(36).substring(2, 6).toUpperCase();
  return `BK${timestamp}${random}`;
};

Booking.prototype.calculateTotalAmount = function() {
  const base = parseFloat(this.baseAmount);
  const discount = parseFloat(this.discountAmount) || 0;
  const tax = parseFloat(this.taxAmount) || 0;
  const service = parseFloat(this.serviceCharge) || 0;

  return (base - discount + tax + service).toFixed(2);
};

Booking.prototype.canBeCancelled = function() {
  return ['pending', 'confirmed'].includes(this.status);
};

Booking.prototype.canBeModified = function() {
  return ['pending', 'confirmed'].includes(this.status);
};

Booking.prototype.getDurationInDays = function() {
  const checkIn = new Date(this.checkInDate);
  const checkOut = new Date(this.checkOutDate);
  const diffTime = Math.abs(checkOut - checkIn);
  return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
};

module.exports = Booking;
