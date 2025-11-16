const Booking = require('../models/Booking');
const BookingHistory = require('../models/BookingHistory');
const Payment = require('../models/Payment');
const Notification = require('../models/Notification');
const Room = require('../models/Room');
const { validationResult } = require('express-validator');
const { Op } = require('sequelize');
const { sequelize } = require('../config/database');

class BookingController {
  /**
   * Create a new booking with detailed validation
   */
  async createBooking(req, res) {
    const transaction = await sequelize.transaction();

    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const {
        userId,
        propertyId,
        roomId,
        checkInDate,
        checkInTime,
        checkOutDate,
        checkOutTime,
        numberOfGuests,
        guestDetails,
        primaryGuestName,
        primaryGuestPhone,
        primaryGuestEmail,
        specialRequests,
        purposeOfStay,
        vehicleDetails,
        discountCode,
        termsAccepted
      } = req.body;

      // Validate terms acceptance
      if (!termsAccepted) {
        await transaction.rollback();
        return res.status(400).json({
          error: 'You must accept the terms and conditions to proceed'
        });
      }

      // Check room availability
      const isAvailable = await this.checkRoomAvailability(
        roomId,
        checkInDate,
        checkOutDate,
        transaction
      );

      if (!isAvailable) {
        await transaction.rollback();
        return res.status(400).json({
          error: 'Room is not available for the selected dates'
        });
      }

      // Get room details for pricing
      const room = await Room.findByPk(roomId, { transaction });
      if (!room) {
        await transaction.rollback();
        return res.status(404).json({ error: 'Room not found' });
      }

      // Calculate pricing
      const pricing = await this.calculatePricing({
        room,
        checkInDate,
        checkOutDate,
        numberOfGuests,
        discountCode
      });

      // Generate booking reference
      const bookingReference = this.generateBookingReference();

      // Create booking
      const booking = await Booking.create({
        bookingReference,
        userId,
        propertyId,
        roomId,
        checkInDate,
        checkInTime: checkInTime || '14:00:00',
        checkOutDate,
        checkOutTime: checkOutTime || '11:00:00',
        numberOfGuests,
        guestDetails,
        primaryGuestName,
        primaryGuestPhone,
        primaryGuestEmail,
        specialRequests,
        purposeOfStay,
        vehicleDetails,
        baseAmount: pricing.baseAmount,
        discountAmount: pricing.discountAmount,
        taxAmount: pricing.taxAmount,
        serviceCharge: pricing.serviceCharge,
        securityDeposit: pricing.securityDeposit,
        totalAmount: pricing.totalAmount,
        status: 'pending',
        bookingSource: req.body.source || 'web',
        isGroupBooking: numberOfGuests > 1,
        termsAccepted: true
      }, { transaction });

      // Create booking history entry
      await BookingHistory.create({
        bookingId: booking.id,
        changedBy: userId,
        previousStatus: null,
        newStatus: 'pending',
        changeType: 'creation',
        changeDetails: { created: true },
        notes: 'Booking created'
      }, { transaction });

      // Block availability calendar
      await this.blockAvailabilityDates(
        roomId,
        checkInDate,
        checkOutDate,
        booking.id,
        transaction
      );

      await transaction.commit();

      // Send confirmation notification (async, non-blocking)
      this.sendBookingNotification(booking.id, 'booking_created');

      res.status(201).json({
        success: true,
        message: 'Booking created successfully',
        data: {
          booking,
          paymentDetails: {
            amount: pricing.totalAmount,
            currency: 'INR'
          }
        }
      });
    } catch (error) {
      await transaction.rollback();
      console.error('Create booking error:', error);
      res.status(500).json({
        error: 'Failed to create booking',
        message: error.message
      });
    }
  }

  /**
   * Get booking details with all related information
   */
  async getBookingDetails(req, res) {
    try {
      const { id } = req.params;

      const booking = await Booking.findByPk(id, {
        include: [
          {
            model: User,
            as: 'user',
            attributes: ['id', 'firstName', 'lastName', 'email', 'phone']
          },
          {
            model: Property,
            as: 'property',
            attributes: ['id', 'name', 'address', 'amenities']
          },
          {
            model: Room,
            as: 'room',
            attributes: ['id', 'roomNumber', 'roomType', 'amenities']
          },
          {
            model: Payment,
            as: 'payments'
          },
          {
            model: BookingHistory,
            as: 'history',
            order: [['createdAt', 'DESC']]
          }
        ]
      });

      if (!booking) {
        return res.status(404).json({ error: 'Booking not found' });
      }

      // Calculate additional details
      const durationDays = booking.getDurationInDays();
      const canCancel = booking.canBeCancelled();
      const canModify = booking.canBeModified();

      res.json({
        success: true,
        data: {
          ...booking.toJSON(),
          computed: {
            durationDays,
            canCancel,
            canModify
          }
        }
      });
    } catch (error) {
      console.error('Get booking details error:', error);
      res.status(500).json({
        error: 'Failed to fetch booking details',
        message: error.message
      });
    }
  }

  /**
   * Update booking status with validation
   */
  async updateBookingStatus(req, res) {
    const transaction = await sequelize.transaction();

    try {
      const { id } = req.params;
      const { status, reason, userId } = req.body;

      const booking = await Booking.findByPk(id, { transaction });
      if (!booking) {
        await transaction.rollback();
        return res.status(404).json({ error: 'Booking not found' });
      }

      const previousStatus = booking.status;

      // Validate status transition
      const isValidTransition = this.validateStatusTransition(
        previousStatus,
        status
      );

      if (!isValidTransition) {
        await transaction.rollback();
        return res.status(400).json({
          error: `Cannot change status from ${previousStatus} to ${status}`
        });
      }

      // Update booking
      booking.status = status;

      if (status === 'confirmed') {
        booking.confirmedAt = new Date();
      } else if (status === 'cancelled') {
        booking.cancelledAt = new Date();
        booking.cancellationReason = reason;

        // Free up availability
        await this.freeAvailabilityDates(
          booking.roomId,
          booking.checkInDate,
          booking.checkOutDate,
          transaction
        );
      } else if (status === 'checked_in') {
        booking.actualCheckInTimestamp = new Date();
      } else if (status === 'checked_out') {
        booking.actualCheckOutTimestamp = new Date();
      }

      await booking.save({ transaction });

      // Record in history
      await BookingHistory.create({
        bookingId: booking.id,
        changedBy: userId,
        previousStatus,
        newStatus: status,
        changeType: 'status_change',
        changeDetails: { status, reason },
        notes: reason || `Status changed to ${status}`
      }, { transaction });

      await transaction.commit();

      // Send notification
      this.sendBookingNotification(booking.id, `booking_${status}`);

      res.json({
        success: true,
        message: 'Booking status updated successfully',
        data: booking
      });
    } catch (error) {
      await transaction.rollback();
      console.error('Update booking status error:', error);
      res.status(500).json({
        error: 'Failed to update booking status',
        message: error.message
      });
    }
  }

  /**
   * Search and filter bookings with advanced options
   */
  async searchBookings(req, res) {
    try {
      const {
        userId,
        propertyId,
        roomId,
        status,
        checkInFrom,
        checkInTo,
        checkOutFrom,
        checkOutTo,
        bookingSource,
        minAmount,
        maxAmount,
        page = 1,
        limit = 20,
        sortBy = 'createdAt',
        sortOrder = 'DESC'
      } = req.query;

      const where = {};

      if (userId) where.userId = userId;
      if (propertyId) where.propertyId = propertyId;
      if (roomId) where.roomId = roomId;
      if (status) where.status = status;
      if (bookingSource) where.bookingSource = bookingSource;

      if (checkInFrom || checkInTo) {
        where.checkInDate = {};
        if (checkInFrom) where.checkInDate[Op.gte] = checkInFrom;
        if (checkInTo) where.checkInDate[Op.lte] = checkInTo;
      }

      if (checkOutFrom || checkOutTo) {
        where.checkOutDate = {};
        if (checkOutFrom) where.checkOutDate[Op.gte] = checkOutFrom;
        if (checkOutTo) where.checkOutDate[Op.lte] = checkOutTo;
      }

      if (minAmount || maxAmount) {
        where.totalAmount = {};
        if (minAmount) where.totalAmount[Op.gte] = minAmount;
        if (maxAmount) where.totalAmount[Op.lte] = maxAmount;
      }

      const offset = (page - 1) * limit;

      const { count, rows: bookings } = await Booking.findAndCountAll({
        where,
        limit: parseInt(limit),
        offset,
        order: [[sortBy, sortOrder]],
        include: [
          {
            model: Property,
            as: 'property',
            attributes: ['id', 'name', 'city']
          },
          {
            model: Room,
            as: 'room',
            attributes: ['id', 'roomNumber', 'roomType']
          }
        ]
      });

      res.json({
        success: true,
        data: {
          bookings,
          pagination: {
            total: count,
            page: parseInt(page),
            limit: parseInt(limit),
            totalPages: Math.ceil(count / limit)
          }
        }
      });
    } catch (error) {
      console.error('Search bookings error:', error);
      res.status(500).json({
        error: 'Failed to search bookings',
        message: error.message
      });
    }
  }

  /**
   * Cancel booking with refund calculation
   */
  async cancelBooking(req, res) {
    const transaction = await sequelize.transaction();

    try {
      const { id } = req.params;
      const { reason, cancelledBy } = req.body;

      const booking = await Booking.findByPk(id, {
        include: [{ model: Payment, as: 'payments' }],
        transaction
      });

      if (!booking) {
        await transaction.rollback();
        return res.status(404).json({ error: 'Booking not found' });
      }

      if (!booking.canBeCancelled()) {
        await transaction.rollback();
        return res.status(400).json({
          error: 'This booking cannot be cancelled'
        });
      }

      // Calculate refund based on cancellation policy
      const refundDetails = await this.calculateRefund(booking);

      // Update booking status
      booking.status = 'cancelled';
      booking.cancelledAt = new Date();
      booking.cancellationReason = reason;
      await booking.save({ transaction });

      // Record in history
      await BookingHistory.create({
        bookingId: booking.id,
        changedBy: cancelledBy,
        previousStatus: booking.status,
        newStatus: 'cancelled',
        changeType: 'cancellation',
        changeDetails: { reason, refundDetails },
        notes: reason
      }, { transaction });

      // Process refund if applicable
      if (refundDetails.refundAmount > 0) {
        await this.processRefund(booking, refundDetails, transaction);
      }

      // Free up availability
      await this.freeAvailabilityDates(
        booking.roomId,
        booking.checkInDate,
        booking.checkOutDate,
        transaction
      );

      await transaction.commit();

      // Send cancellation notification
      this.sendBookingNotification(booking.id, 'booking_cancelled');

      res.json({
        success: true,
        message: 'Booking cancelled successfully',
        data: {
          booking,
          refundDetails
        }
      });
    } catch (error) {
      await transaction.rollback();
      console.error('Cancel booking error:', error);
      res.status(500).json({
        error: 'Failed to cancel booking',
        message: error.message
      });
    }
  }

  /**
   * Get booking analytics and reports
   */
  async getBookingAnalytics(req, res) {
    try {
      const { propertyId, startDate, endDate } = req.query;

      const where = {};
      if (propertyId) where.propertyId = propertyId;
      if (startDate && endDate) {
        where.createdAt = {
          [Op.between]: [startDate, endDate]
        };
      }

      // Total bookings by status
      const bookingsByStatus = await Booking.findAll({
        where,
        attributes: [
          'status',
          [sequelize.fn('COUNT', sequelize.col('id')), 'count'],
          [sequelize.fn('SUM', sequelize.col('total_amount')), 'totalRevenue']
        ],
        group: ['status']
      });

      // Bookings by source
      const bookingsBySource = await Booking.findAll({
        where,
        attributes: [
          'booking_source',
          [sequelize.fn('COUNT', sequelize.col('id')), 'count']
        ],
        group: ['booking_source']
      });

      // Daily bookings trend
      const dailyBookings = await Booking.findAll({
        where,
        attributes: [
          [sequelize.fn('DATE', sequelize.col('created_at')), 'date'],
          [sequelize.fn('COUNT', sequelize.col('id')), 'count'],
          [sequelize.fn('SUM', sequelize.col('total_amount')), 'revenue']
        ],
        group: [sequelize.fn('DATE', sequelize.col('created_at'))],
        order: [[sequelize.fn('DATE', sequelize.col('created_at')), 'ASC']]
      });

      // Average booking value
      const avgBookingValue = await Booking.findOne({
        where,
        attributes: [
          [sequelize.fn('AVG', sequelize.col('total_amount')), 'avgValue']
        ]
      });

      // Occupancy rate
      const occupancyRate = await this.calculateOccupancyRate(
        propertyId,
        startDate,
        endDate
      );

      res.json({
        success: true,
        data: {
          bookingsByStatus,
          bookingsBySource,
          dailyBookings,
          avgBookingValue: avgBookingValue.get('avgValue'),
          occupancyRate
        }
      });
    } catch (error) {
      console.error('Get booking analytics error:', error);
      res.status(500).json({
        error: 'Failed to fetch booking analytics',
        message: error.message
      });
    }
  }

  // Helper methods

  generateBookingReference() {
    const timestamp = Date.now().toString(36).toUpperCase();
    const random = Math.random().toString(36).substring(2, 6).toUpperCase();
    return `BK${timestamp}${random}`;
  }

  async checkRoomAvailability(roomId, checkInDate, checkOutDate, transaction) {
    const conflictingBookings = await Booking.count({
      where: {
        roomId,
        status: {
          [Op.notIn]: ['cancelled', 'no_show', 'completed']
        },
        [Op.or]: [
          {
            checkInDate: {
              [Op.between]: [checkInDate, checkOutDate]
            }
          },
          {
            checkOutDate: {
              [Op.between]: [checkInDate, checkOutDate]
            }
          },
          {
            [Op.and]: [
              { checkInDate: { [Op.lte]: checkInDate } },
              { checkOutDate: { [Op.gte]: checkOutDate } }
            ]
          }
        ]
      },
      transaction
    });

    return conflictingBookings === 0;
  }

  async calculatePricing({ room, checkInDate, checkOutDate, numberOfGuests, discountCode }) {
    const checkIn = new Date(checkInDate);
    const checkOut = new Date(checkOutDate);
    const days = Math.ceil((checkOut - checkIn) / (1000 * 60 * 60 * 24));

    const baseAmount = parseFloat(room.basePrice) * days;
    const taxRate = 0.12; // 12% GST
    const serviceChargeRate = 0.05; // 5% service charge

    let discountAmount = 0;
    if (discountCode) {
      // Apply discount logic here
      discountAmount = baseAmount * 0.1; // Example: 10% discount
    }

    const taxAmount = (baseAmount - discountAmount) * taxRate;
    const serviceCharge = (baseAmount - discountAmount) * serviceChargeRate;
    const securityDeposit = parseFloat(room.basePrice) * 0.5; // 50% of daily rate
    const totalAmount = baseAmount - discountAmount + taxAmount + serviceCharge;

    return {
      baseAmount: baseAmount.toFixed(2),
      discountAmount: discountAmount.toFixed(2),
      taxAmount: taxAmount.toFixed(2),
      serviceCharge: serviceCharge.toFixed(2),
      securityDeposit: securityDeposit.toFixed(2),
      totalAmount: totalAmount.toFixed(2)
    };
  }

  validateStatusTransition(currentStatus, newStatus) {
    const validTransitions = {
      pending: ['confirmed', 'cancelled'],
      confirmed: ['checked_in', 'cancelled', 'no_show'],
      checked_in: ['checked_out'],
      checked_out: ['completed'],
      cancelled: [],
      no_show: [],
      completed: []
    };

    return validTransitions[currentStatus]?.includes(newStatus) || false;
  }

  async calculateRefund(booking) {
    const now = new Date();
    const checkIn = new Date(booking.checkInDate);
    const hoursUntilCheckIn = (checkIn - now) / (1000 * 60 * 60);

    let refundPercentage = 0;

    if (hoursUntilCheckIn > 48) {
      refundPercentage = 90; // 90% refund if cancelled 48+ hours before
    } else if (hoursUntilCheckIn > 24) {
      refundPercentage = 50; // 50% refund if cancelled 24-48 hours before
    } else {
      refundPercentage = 0; // No refund if cancelled less than 24 hours before
    }

    const refundAmount = (parseFloat(booking.totalAmount) * refundPercentage) / 100;

    return {
      refundAmount: refundAmount.toFixed(2),
      refundPercentage,
      policy: `${refundPercentage}% refund policy applied`
    };
  }

  async blockAvailabilityDates(roomId, checkInDate, checkOutDate, bookingId, transaction) {
    // Implementation for blocking availability calendar dates
    // This would insert records into availability_calendar table
  }

  async freeAvailabilityDates(roomId, checkInDate, checkOutDate, transaction) {
    // Implementation for freeing up availability calendar dates
  }

  async processRefund(booking, refundDetails, transaction) {
    // Implementation for processing refund through payment gateway
  }

  async sendBookingNotification(bookingId, notificationType) {
    // Implementation for sending notifications (email, SMS, push)
  }

  async calculateOccupancyRate(propertyId, startDate, endDate) {
    // Implementation for calculating occupancy rate
    return 0;
  }
}

module.exports = new BookingController();
