const nodemailer = require('nodemailer');
const twilio = require('twilio');
const Notification = require('../models/Notification');
const Booking = require('../models/Booking');

class NotificationService {
  constructor() {
    // Email configuration
    this.emailTransporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST || 'smtp.gmail.com',
      port: process.env.SMTP_PORT || 587,
      secure: false,
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASSWORD
      }
    });

    // SMS configuration (Twilio)
    this.twilioClient = twilio(
      process.env.TWILIO_ACCOUNT_SID,
      process.env.TWILIO_AUTH_TOKEN
    );
    this.twilioPhoneNumber = process.env.TWILIO_PHONE_NUMBER;
  }

  /**
   * Send booking confirmation email
   */
  async sendBookingConfirmation(booking) {
    try {
      const emailContent = this.generateBookingConfirmationEmail(booking);

      const notification = await Notification.create({
        userId: booking.userId,
        bookingId: booking.id,
        notificationType: 'email',
        notificationCategory: 'booking_confirmation',
        recipient: booking.primaryGuestEmail,
        subject: `Booking Confirmation - ${booking.bookingReference}`,
        message: emailContent,
        status: 'pending'
      });

      await this.sendEmail(
        booking.primaryGuestEmail,
        `Booking Confirmation - ${booking.bookingReference}`,
        emailContent,
        notification.id
      );

      // Also send SMS
      await this.sendSMS(
        booking.primaryGuestPhone,
        `Your booking ${booking.bookingReference} is confirmed! Check-in: ${booking.checkInDate}. Thank you for choosing PGPay.`,
        booking.id,
        booking.userId,
        'booking_confirmation'
      );

      return true;
    } catch (error) {
      console.error('Send booking confirmation error:', error);
      return false;
    }
  }

  /**
   * Send booking reminder (24 hours before check-in)
   */
  async sendBookingReminder(booking) {
    try {
      const emailContent = this.generateBookingReminderEmail(booking);

      const notification = await Notification.create({
        userId: booking.userId,
        bookingId: booking.id,
        notificationType: 'email',
        notificationCategory: 'reminder',
        recipient: booking.primaryGuestEmail,
        subject: `Reminder: Check-in Tomorrow - ${booking.bookingReference}`,
        message: emailContent,
        status: 'pending'
      });

      await this.sendEmail(
        booking.primaryGuestEmail,
        `Reminder: Check-in Tomorrow - ${booking.bookingReference}`,
        emailContent,
        notification.id
      );

      await this.sendSMS(
        booking.primaryGuestPhone,
        `Reminder: Your check-in is tomorrow at ${booking.property.name}. Booking ref: ${booking.bookingReference}`,
        booking.id,
        booking.userId,
        'reminder'
      );

      return true;
    } catch (error) {
      console.error('Send booking reminder error:', error);
      return false;
    }
  }

  /**
   * Send cancellation confirmation
   */
  async sendCancellationConfirmation(booking, refundDetails) {
    try {
      const emailContent = this.generateCancellationEmail(booking, refundDetails);

      const notification = await Notification.create({
        userId: booking.userId,
        bookingId: booking.id,
        notificationType: 'email',
        notificationCategory: 'cancellation',
        recipient: booking.primaryGuestEmail,
        subject: `Booking Cancelled - ${booking.bookingReference}`,
        message: emailContent,
        status: 'pending'
      });

      await this.sendEmail(
        booking.primaryGuestEmail,
        `Booking Cancelled - ${booking.bookingReference}`,
        emailContent,
        notification.id
      );

      await this.sendSMS(
        booking.primaryGuestPhone,
        `Your booking ${booking.bookingReference} has been cancelled. Refund of ₹${refundDetails.refundAmount} will be processed in 5-7 business days.`,
        booking.id,
        booking.userId,
        'cancellation'
      );

      return true;
    } catch (error) {
      console.error('Send cancellation confirmation error:', error);
      return false;
    }
  }

  /**
   * Send payment confirmation
   */
  async sendPaymentConfirmation(booking, payment) {
    try {
      const emailContent = this.generatePaymentConfirmationEmail(booking, payment);

      await this.sendEmail(
        booking.primaryGuestEmail,
        `Payment Received - ${booking.bookingReference}`,
        emailContent
      );

      return true;
    } catch (error) {
      console.error('Send payment confirmation error:', error);
      return false;
    }
  }

  /**
   * Send email
   */
  async sendEmail(to, subject, html, notificationId = null) {
    try {
      const info = await this.emailTransporter.sendMail({
        from: `"PGPay Bookings" <${process.env.SMTP_FROM || 'noreply@pgpay.com'}>`,
        to,
        subject,
        html
      });

      if (notificationId) {
        await Notification.update(
          {
            status: 'sent',
            sentAt: new Date(),
            providerResponse: { messageId: info.messageId }
          },
          { where: { id: notificationId } }
        );
      }

      console.log('Email sent:', info.messageId);
      return true;
    } catch (error) {
      console.error('Send email error:', error);

      if (notificationId) {
        await Notification.update(
          {
            status: 'failed',
            failedAt: new Date(),
            failureReason: error.message
          },
          { where: { id: notificationId } }
        );
      }

      return false;
    }
  }

  /**
   * Send SMS
   */
  async sendSMS(to, message, bookingId, userId, category) {
    try {
      const notification = await Notification.create({
        userId,
        bookingId,
        notificationType: 'sms',
        notificationCategory: category,
        recipient: to,
        message,
        status: 'pending'
      });

      const result = await this.twilioClient.messages.create({
        body: message,
        from: this.twilioPhoneNumber,
        to: `+91${to}` // Assuming Indian numbers
      });

      await Notification.update(
        {
          status: 'sent',
          sentAt: new Date(),
          providerResponse: { sid: result.sid }
        },
        { where: { id: notification.id } }
      );

      console.log('SMS sent:', result.sid);
      return true;
    } catch (error) {
      console.error('Send SMS error:', error);

      await Notification.update(
        {
          status: 'failed',
          failedAt: new Date(),
          failureReason: error.message
        },
        { where: { id: notification.id } }
      );

      return false;
    }
  }

  /**
   * Send WhatsApp message (via Twilio)
   */
  async sendWhatsApp(to, message, bookingId, userId, category) {
    try {
      const notification = await Notification.create({
        userId,
        bookingId,
        notificationType: 'whatsapp',
        notificationCategory: category,
        recipient: to,
        message,
        status: 'pending'
      });

      const result = await this.twilioClient.messages.create({
        body: message,
        from: `whatsapp:${this.twilioPhoneNumber}`,
        to: `whatsapp:+91${to}`
      });

      await Notification.update(
        {
          status: 'sent',
          sentAt: new Date(),
          providerResponse: { sid: result.sid }
        },
        { where: { id: notification.id } }
      );

      return true;
    } catch (error) {
      console.error('Send WhatsApp error:', error);
      return false;
    }
  }

  // Email templates

  generateBookingConfirmationEmail(booking) {
    return `
      <!DOCTYPE html>
      <html>
      <head>
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background: #2563eb; color: white; padding: 20px; text-align: center; }
          .content { background: #f9fafb; padding: 20px; }
          .booking-details { background: white; padding: 20px; margin: 20px 0; border-radius: 8px; }
          .detail-row { display: flex; justify-content: space-between; padding: 10px 0; border-bottom: 1px solid #e5e7eb; }
          .total { font-size: 1.2em; font-weight: bold; color: #2563eb; }
          .footer { text-align: center; padding: 20px; color: #6b7280; font-size: 0.9em; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>Booking Confirmed!</h1>
            <p>Reference: ${booking.bookingReference}</p>
          </div>

          <div class="content">
            <p>Dear ${booking.primaryGuestName},</p>
            <p>Thank you for booking with PGPay. Your reservation has been confirmed.</p>

            <div class="booking-details">
              <h2>Booking Details</h2>

              <div class="detail-row">
                <span>Property:</span>
                <span><strong>${booking.property?.name}</strong></span>
              </div>

              <div class="detail-row">
                <span>Room:</span>
                <span>${booking.room?.roomNumber} - ${booking.room?.roomType}</span>
              </div>

              <div class="detail-row">
                <span>Check-in:</span>
                <span>${booking.checkInDate} at ${booking.checkInTime || '2:00 PM'}</span>
              </div>

              <div class="detail-row">
                <span>Check-out:</span>
                <span>${booking.checkOutDate} at ${booking.checkOutTime || '11:00 AM'}</span>
              </div>

              <div class="detail-row">
                <span>Guests:</span>
                <span>${booking.numberOfGuests}</span>
              </div>

              <div class="detail-row">
                <span>Base Amount:</span>
                <span>₹${booking.baseAmount}</span>
              </div>

              <div class="detail-row">
                <span>Tax:</span>
                <span>₹${booking.taxAmount}</span>
              </div>

              <div class="detail-row total">
                <span>Total Amount:</span>
                <span>₹${booking.totalAmount}</span>
              </div>
            </div>

            <div style="background: #fef3c7; padding: 15px; border-radius: 8px; margin: 20px 0;">
              <p><strong>Important:</strong></p>
              <ul>
                <li>Please carry a valid ID proof at check-in</li>
                <li>Early check-in/late check-out subject to availability</li>
                <li>Security deposit: ₹${booking.securityDeposit} (refundable)</li>
              </ul>
            </div>

            <p>Looking forward to hosting you!</p>
            <p>Best regards,<br>The PGPay Team</p>
          </div>

          <div class="footer">
            <p>For any queries, contact us at support@pgpay.com or call +91-1234567890</p>
            <p>&copy; 2024 PGPay. All rights reserved.</p>
          </div>
        </div>
      </body>
      </html>
    `;
  }

  generateBookingReminderEmail(booking) {
    return `
      <!DOCTYPE html>
      <html>
      <head>
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background: #10b981; color: white; padding: 20px; text-align: center; }
          .content { padding: 20px; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>Check-in Reminder</h1>
            <p>Your stay begins tomorrow!</p>
          </div>

          <div class="content">
            <p>Dear ${booking.primaryGuestName},</p>
            <p>This is a friendly reminder that your check-in is scheduled for tomorrow.</p>

            <div style="background: #f0fdf4; padding: 20px; margin: 20px 0; border-left: 4px solid #10b981;">
              <h3>Tomorrow's Check-in</h3>
              <p><strong>Date:</strong> ${booking.checkInDate}</p>
              <p><strong>Time:</strong> ${booking.checkInTime || '2:00 PM'}</p>
              <p><strong>Property:</strong> ${booking.property?.name}</p>
              <p><strong>Booking Reference:</strong> ${booking.bookingReference}</p>
            </div>

            <p><strong>What to bring:</strong></p>
            <ul>
              <li>Valid Government ID</li>
              <li>Booking confirmation (this email)</li>
              <li>Security deposit amount</li>
            </ul>

            <p>We look forward to welcoming you!</p>
            <p>Best regards,<br>The PGPay Team</p>
          </div>
        </div>
      </body>
      </html>
    `;
  }

  generateCancellationEmail(booking, refundDetails) {
    return `
      <!DOCTYPE html>
      <html>
      <head>
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background: #dc2626; color: white; padding: 20px; text-align: center; }
          .content { padding: 20px; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>Booking Cancelled</h1>
            <p>Reference: ${booking.bookingReference}</p>
          </div>

          <div class="content">
            <p>Dear ${booking.primaryGuestName},</p>
            <p>Your booking has been successfully cancelled as per your request.</p>

            <div style="background: #fee2e2; padding: 20px; margin: 20px 0; border-radius: 8px;">
              <h3>Refund Details</h3>
              <p><strong>Refund Amount:</strong> ₹${refundDetails.refundAmount}</p>
              <p><strong>Refund Policy:</strong> ${refundDetails.policy}</p>
              <p><strong>Processing Time:</strong> 5-7 business days</p>
            </div>

            <p>The refund will be processed to your original payment method.</p>

            <p>We hope to serve you again in the future.</p>
            <p>Best regards,<br>The PGPay Team</p>
          </div>
        </div>
      </body>
      </html>
    `;
  }

  generatePaymentConfirmationEmail(booking, payment) {
    return `
      <!DOCTYPE html>
      <html>
      <head>
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background: #10b981; color: white; padding: 20px; text-align: center; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>Payment Received</h1>
          </div>

          <div style="padding: 20px;">
            <p>Dear ${booking.primaryGuestName},</p>
            <p>We have received your payment of <strong>₹${payment.amount}</strong> for booking ${booking.bookingReference}.</p>

            <div style="background: #f0fdf4; padding: 15px; margin: 20px 0; border-radius: 8px;">
              <p><strong>Payment Reference:</strong> ${payment.paymentReference}</p>
              <p><strong>Payment Method:</strong> ${payment.paymentMethod}</p>
              <p><strong>Date:</strong> ${new Date().toLocaleDateString()}</p>
            </div>

            <p>Thank you for your payment!</p>
            <p>Best regards,<br>The PGPay Team</p>
          </div>
        </div>
      </body>
      </html>
    `;
  }
}

module.exports = new NotificationService();
