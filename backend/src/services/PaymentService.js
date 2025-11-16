const Razorpay = require('razorpay');
const Stripe = require('stripe');
const Payment = require('../models/Payment');
const Booking = require('../models/Booking');
const crypto = require('crypto');

class PaymentService {
  constructor() {
    // Initialize Razorpay
    this.razorpay = new Razorpay({
      key_id: process.env.RAZORPAY_KEY_ID,
      key_secret: process.env.RAZORPAY_KEY_SECRET
    });

    // Initialize Stripe
    this.stripe = new Stripe(process.env.STRIPE_SECRET_KEY);
  }

  /**
   * Create Razorpay order
   */
  async createRazorpayOrder(booking) {
    try {
      const options = {
        amount: Math.round(parseFloat(booking.totalAmount) * 100), // Amount in paise
        currency: 'INR',
        receipt: booking.bookingReference,
        notes: {
          bookingId: booking.id,
          propertyId: booking.propertyId,
          userId: booking.userId
        }
      };

      const order = await this.razorpay.orders.create(options);

      // Create payment record
      const payment = await Payment.create({
        bookingId: booking.id,
        paymentReference: order.id,
        amount: booking.totalAmount,
        paymentType: 'booking',
        paymentMethod: 'razorpay',
        paymentGateway: 'razorpay',
        status: 'initiated',
        gatewayResponse: order
      });

      return {
        orderId: order.id,
        amount: options.amount,
        currency: options.currency,
        paymentId: payment.id
      };
    } catch (error) {
      console.error('Create Razorpay order error:', error);
      throw error;
    }
  }

  /**
   * Verify Razorpay payment
   */
  async verifyRazorpayPayment(paymentData) {
    try {
      const {
        razorpay_order_id,
        razorpay_payment_id,
        razorpay_signature,
        bookingId
      } = paymentData;

      // Verify signature
      const generatedSignature = crypto
        .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
        .update(`${razorpay_order_id}|${razorpay_payment_id}`)
        .digest('hex');

      if (generatedSignature !== razorpay_signature) {
        throw new Error('Invalid payment signature');
      }

      // Fetch payment details from Razorpay
      const paymentDetails = await this.razorpay.payments.fetch(razorpay_payment_id);

      // Update payment record
      const payment = await Payment.findOne({
        where: { paymentReference: razorpay_order_id }
      });

      if (!payment) {
        throw new Error('Payment record not found');
      }

      await payment.update({
        status: 'completed',
        gatewayTransactionId: razorpay_payment_id,
        gatewayResponse: paymentDetails,
        completedAt: new Date()
      });

      // Update booking status
      const booking = await Booking.findByPk(bookingId);
      if (booking) {
        await booking.update({
          status: 'confirmed',
          confirmedAt: new Date()
        });
      }

      return {
        success: true,
        payment,
        booking
      };
    } catch (error) {
      console.error('Verify Razorpay payment error:', error);

      // Mark payment as failed
      const payment = await Payment.findOne({
        where: { paymentReference: paymentData.razorpay_order_id }
      });

      if (payment) {
        await payment.update({
          status: 'failed',
          failedAt: new Date(),
          failureReason: error.message
        });
      }

      throw error;
    }
  }

  /**
   * Create Stripe payment intent
   */
  async createStripePaymentIntent(booking) {
    try {
      const paymentIntent = await this.stripe.paymentIntents.create({
        amount: Math.round(parseFloat(booking.totalAmount) * 100), // Amount in paise
        currency: 'inr',
        metadata: {
          bookingId: booking.id,
          bookingReference: booking.bookingReference,
          userId: booking.userId
        },
        description: `Booking payment for ${booking.bookingReference}`
      });

      // Create payment record
      const payment = await Payment.create({
        bookingId: booking.id,
        paymentReference: paymentIntent.id,
        amount: booking.totalAmount,
        paymentType: 'booking',
        paymentMethod: 'stripe',
        paymentGateway: 'stripe',
        status: 'initiated',
        gatewayResponse: paymentIntent
      });

      return {
        clientSecret: paymentIntent.client_secret,
        paymentIntentId: paymentIntent.id,
        paymentId: payment.id
      };
    } catch (error) {
      console.error('Create Stripe payment intent error:', error);
      throw error;
    }
  }

  /**
   * Verify Stripe payment
   */
  async verifyStripePayment(paymentIntentId, bookingId) {
    try {
      const paymentIntent = await this.stripe.paymentIntents.retrieve(paymentIntentId);

      const payment = await Payment.findOne({
        where: { paymentReference: paymentIntentId }
      });

      if (!payment) {
        throw new Error('Payment record not found');
      }

      if (paymentIntent.status === 'succeeded') {
        await payment.update({
          status: 'completed',
          gatewayTransactionId: paymentIntent.id,
          gatewayResponse: paymentIntent,
          completedAt: new Date()
        });

        // Update booking status
        const booking = await Booking.findByPk(bookingId);
        if (booking) {
          await booking.update({
            status: 'confirmed',
            confirmedAt: new Date()
          });
        }

        return {
          success: true,
          payment,
          booking
        };
      } else {
        await payment.update({
          status: 'failed',
          failedAt: new Date(),
          failureReason: `Payment status: ${paymentIntent.status}`
        });

        throw new Error('Payment not successful');
      }
    } catch (error) {
      console.error('Verify Stripe payment error:', error);
      throw error;
    }
  }

  /**
   * Process refund
   */
  async processRefund(payment, refundAmount, reason) {
    try {
      let refundResult;

      if (payment.paymentGateway === 'razorpay') {
        refundResult = await this.razorpay.payments.refund(
          payment.gatewayTransactionId,
          {
            amount: Math.round(parseFloat(refundAmount) * 100),
            notes: { reason }
          }
        );
      } else if (payment.paymentGateway === 'stripe') {
        refundResult = await this.stripe.refunds.create({
          payment_intent: payment.gatewayTransactionId,
          amount: Math.round(parseFloat(refundAmount) * 100),
          reason: 'requested_by_customer'
        });
      }

      // Update payment record
      await payment.update({
        status: 'refunded',
        refundAmount,
        refundInitiatedAt: new Date(),
        refundCompletedAt: new Date(),
        refundReference: refundResult.id,
        gatewayResponse: {
          ...payment.gatewayResponse,
          refund: refundResult
        }
      });

      return {
        success: true,
        refundId: refundResult.id,
        refundAmount
      };
    } catch (error) {
      console.error('Process refund error:', error);
      throw error;
    }
  }

  /**
   * Process partial refund
   */
  async processPartialRefund(payment, refundAmount, reason) {
    try {
      const totalRefunded = parseFloat(payment.refundAmount || 0) + parseFloat(refundAmount);

      if (totalRefunded > parseFloat(payment.amount)) {
        throw new Error('Refund amount exceeds payment amount');
      }

      let refundResult;

      if (payment.paymentGateway === 'razorpay') {
        refundResult = await this.razorpay.payments.refund(
          payment.gatewayTransactionId,
          {
            amount: Math.round(parseFloat(refundAmount) * 100),
            notes: { reason, type: 'partial' }
          }
        );
      } else if (payment.paymentGateway === 'stripe') {
        refundResult = await this.stripe.refunds.create({
          payment_intent: payment.gatewayTransactionId,
          amount: Math.round(parseFloat(refundAmount) * 100)
        });
      }

      // Update payment record
      await payment.update({
        status: totalRefunded === parseFloat(payment.amount) ? 'refunded' : 'partially_refunded',
        refundAmount: totalRefunded,
        refundInitiatedAt: payment.refundInitiatedAt || new Date(),
        refundCompletedAt: new Date(),
        gatewayResponse: {
          ...payment.gatewayResponse,
          partialRefunds: [
            ...(payment.gatewayResponse?.partialRefunds || []),
            refundResult
          ]
        }
      });

      return {
        success: true,
        refundId: refundResult.id,
        refundAmount,
        totalRefunded
      };
    } catch (error) {
      console.error('Process partial refund error:', error);
      throw error;
    }
  }

  /**
   * Get payment status
   */
  async getPaymentStatus(paymentReference, gateway) {
    try {
      let paymentDetails;

      if (gateway === 'razorpay') {
        paymentDetails = await this.razorpay.payments.fetch(paymentReference);
      } else if (gateway === 'stripe') {
        paymentDetails = await this.stripe.paymentIntents.retrieve(paymentReference);
      }

      return paymentDetails;
    } catch (error) {
      console.error('Get payment status error:', error);
      throw error;
    }
  }

  /**
   * Capture payment (for authorized but not captured payments)
   */
  async capturePayment(paymentId, amount) {
    try {
      const payment = await Payment.findByPk(paymentId);

      if (!payment) {
        throw new Error('Payment not found');
      }

      let captureResult;

      if (payment.paymentGateway === 'razorpay') {
        captureResult = await this.razorpay.payments.capture(
          payment.gatewayTransactionId,
          Math.round(parseFloat(amount) * 100),
          'INR'
        );
      } else if (payment.paymentGateway === 'stripe') {
        captureResult = await this.stripe.paymentIntents.capture(
          payment.gatewayTransactionId,
          {
            amount_to_capture: Math.round(parseFloat(amount) * 100)
          }
        );
      }

      await payment.update({
        status: 'completed',
        completedAt: new Date(),
        gatewayResponse: {
          ...payment.gatewayResponse,
          capture: captureResult
        }
      });

      return {
        success: true,
        payment
      };
    } catch (error) {
      console.error('Capture payment error:', error);
      throw error;
    }
  }

  /**
   * Process security deposit
   */
  async processSecurityDeposit(booking) {
    try {
      const depositAmount = booking.securityDeposit;

      if (!depositAmount || depositAmount <= 0) {
        return null;
      }

      const options = {
        amount: Math.round(parseFloat(depositAmount) * 100),
        currency: 'INR',
        receipt: `${booking.bookingReference}-DEPOSIT`,
        notes: {
          bookingId: booking.id,
          type: 'security_deposit'
        }
      };

      const order = await this.razorpay.orders.create(options);

      const payment = await Payment.create({
        bookingId: booking.id,
        paymentReference: order.id,
        amount: depositAmount,
        paymentType: 'deposit',
        paymentMethod: 'razorpay',
        paymentGateway: 'razorpay',
        status: 'initiated',
        gatewayResponse: order
      });

      return {
        orderId: order.id,
        amount: options.amount,
        paymentId: payment.id
      };
    } catch (error) {
      console.error('Process security deposit error:', error);
      throw error;
    }
  }

  /**
   * Refund security deposit
   */
  async refundSecurityDeposit(booking, deductions = 0) {
    try {
      const depositPayment = await Payment.findOne({
        where: {
          bookingId: booking.id,
          paymentType: 'deposit',
          status: 'completed'
        }
      });

      if (!depositPayment) {
        throw new Error('Security deposit payment not found');
      }

      const refundAmount = parseFloat(depositPayment.amount) - parseFloat(deductions);

      if (refundAmount <= 0) {
        return {
          success: true,
          message: 'No refund due to deductions',
          deductions
        };
      }

      const refundResult = await this.processRefund(
        depositPayment,
        refundAmount,
        'Security deposit refund'
      );

      return {
        ...refundResult,
        deductions,
        refundedAmount: refundAmount
      };
    } catch (error) {
      console.error('Refund security deposit error:', error);
      throw error;
    }
  }
}

module.exports = new PaymentService();
