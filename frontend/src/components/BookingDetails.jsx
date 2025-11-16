import React, { useState, useEffect } from 'react';
import { format } from 'date-fns';
import {
  Calendar,
  Users,
  MapPin,
  Phone,
  Mail,
  CreditCard,
  Clock,
  CheckCircle,
  XCircle,
  AlertCircle,
  Download,
  Edit,
  MessageSquare
} from 'lucide-react';
import { toast } from 'react-toastify';

const BookingDetails = ({ bookingId }) => {
  const [booking, setBooking] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [cancellationReason, setCancellationReason] = useState('');

  useEffect(() => {
    fetchBookingDetails();
  }, [bookingId]);

  const fetchBookingDetails = async () => {
    try {
      const response = await fetch(`/api/bookings/${bookingId}`, {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
      });

      const result = await response.json();

      if (result.success) {
        setBooking(result.data);
      } else {
        toast.error('Failed to fetch booking details');
      }
    } catch (error) {
      toast.error('An error occurred while fetching booking details');
    } finally {
      setLoading(false);
    }
  };

  const handleCancelBooking = async () => {
    if (!cancellationReason.trim()) {
      toast.error('Please provide a cancellation reason');
      return;
    }

    try {
      const response = await fetch(`/api/bookings/${bookingId}/cancel`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify({
          reason: cancellationReason,
          cancelledBy: booking.userId
        })
      });

      const result = await response.json();

      if (result.success) {
        toast.success('Booking cancelled successfully');
        setShowCancelModal(false);
        fetchBookingDetails();
      } else {
        toast.error(result.error || 'Failed to cancel booking');
      }
    } catch (error) {
      toast.error('An error occurred while cancelling the booking');
    }
  };

  const downloadInvoice = async () => {
    try {
      const response = await fetch(`/api/bookings/${bookingId}/invoice`, {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
      });

      // Handle PDF download
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `invoice-${booking.bookingReference}.pdf`;
      a.click();
    } catch (error) {
      toast.error('Failed to download invoice');
    }
  };

  const getStatusColor = (status) => {
    const colors = {
      pending: 'bg-yellow-100 text-yellow-800',
      confirmed: 'bg-blue-100 text-blue-800',
      checked_in: 'bg-green-100 text-green-800',
      checked_out: 'bg-purple-100 text-purple-800',
      completed: 'bg-gray-100 text-gray-800',
      cancelled: 'bg-red-100 text-red-800',
      no_show: 'bg-orange-100 text-orange-800'
    };
    return colors[status] || 'bg-gray-100 text-gray-800';
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'confirmed':
      case 'checked_in':
      case 'completed':
        return <CheckCircle className="w-5 h-5" />;
      case 'cancelled':
      case 'no_show':
        return <XCircle className="w-5 h-5" />;
      default:
        return <AlertCircle className="w-5 h-5" />;
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (!booking) {
    return (
      <div className="text-center py-12">
        <p className="text-gray-600">Booking not found</p>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto p-6">
      {/* Header */}
      <div className="bg-white rounded-lg shadow-lg p-6 mb-6">
        <div className="flex justify-between items-start">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 mb-2">
              Booking Details
            </h1>
            <p className="text-gray-600">
              Reference: <span className="font-semibold">{booking.bookingReference}</span>
            </p>
          </div>

          <div className="flex items-center space-x-3">
            <div className={`px-4 py-2 rounded-full flex items-center space-x-2 ${getStatusColor(booking.status)}`}>
              {getStatusIcon(booking.status)}
              <span className="font-semibold capitalize">{booking.status.replace('_', ' ')}</span>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Details */}
        <div className="lg:col-span-2 space-y-6">
          {/* Property & Room Details */}
          <div className="bg-white rounded-lg shadow-lg p-6">
            <h2 className="text-xl font-semibold mb-4">Property Details</h2>
            <div className="space-y-3">
              <div className="flex items-start">
                <MapPin className="w-5 h-5 text-gray-400 mr-3 mt-1" />
                <div>
                  <p className="font-semibold">{booking.property?.name}</p>
                  <p className="text-gray-600 text-sm">{booking.property?.address}</p>
                </div>
              </div>

              <div className="flex items-center">
                <div className="w-5 h-5 text-gray-400 mr-3" />
                <p className="text-gray-700">
                  Room: <span className="font-semibold">{booking.room?.roomNumber}</span>
                  {' - '}
                  <span className="text-sm text-gray-600">{booking.room?.roomType}</span>
                </p>
              </div>
            </div>
          </div>

          {/* Booking Dates */}
          <div className="bg-white rounded-lg shadow-lg p-6">
            <h2 className="text-xl font-semibold mb-4">Booking Dates</h2>
            <div className="grid grid-cols-2 gap-4">
              <div className="border rounded-lg p-4">
                <div className="flex items-center text-gray-600 mb-2">
                  <Calendar className="w-4 h-4 mr-2" />
                  <span className="text-sm">Check-in</span>
                </div>
                <p className="font-semibold text-lg">
                  {format(new Date(booking.checkInDate), 'dd MMM yyyy')}
                </p>
                <p className="text-sm text-gray-600">
                  {booking.checkInTime || '2:00 PM'}
                </p>
              </div>

              <div className="border rounded-lg p-4">
                <div className="flex items-center text-gray-600 mb-2">
                  <Calendar className="w-4 h-4 mr-2" />
                  <span className="text-sm">Check-out</span>
                </div>
                <p className="font-semibold text-lg">
                  {format(new Date(booking.checkOutDate), 'dd MMM yyyy')}
                </p>
                <p className="text-sm text-gray-600">
                  {booking.checkOutTime || '11:00 AM'}
                </p>
              </div>
            </div>

            <div className="mt-4 bg-blue-50 p-3 rounded-lg">
              <p className="text-sm text-blue-800">
                <Clock className="inline w-4 h-4 mr-1" />
                Duration: <span className="font-semibold">{booking.computed?.durationDays} days</span>
              </p>
            </div>
          </div>

          {/* Guest Information */}
          <div className="bg-white rounded-lg shadow-lg p-6">
            <h2 className="text-xl font-semibold mb-4">Guest Information</h2>
            <div className="space-y-3">
              <div className="flex items-center">
                <Users className="w-5 h-5 text-gray-400 mr-3" />
                <span>{booking.numberOfGuests} Guest(s)</span>
              </div>

              <div className="flex items-center">
                <div className="w-5 h-5 text-gray-400 mr-3" />
                <span className="font-semibold">{booking.primaryGuestName}</span>
              </div>

              <div className="flex items-center">
                <Phone className="w-5 h-5 text-gray-400 mr-3" />
                <span>{booking.primaryGuestPhone}</span>
              </div>

              <div className="flex items-center">
                <Mail className="w-5 h-5 text-gray-400 mr-3" />
                <span>{booking.primaryGuestEmail}</span>
              </div>

              {booking.purposeOfStay && (
                <div className="flex items-center">
                  <MessageSquare className="w-5 h-5 text-gray-400 mr-3" />
                  <span>Purpose: {booking.purposeOfStay}</span>
                </div>
              )}

              {booking.specialRequests && (
                <div className="mt-4 p-3 bg-gray-50 rounded-lg">
                  <p className="text-sm font-medium text-gray-700 mb-1">Special Requests:</p>
                  <p className="text-sm text-gray-600">{booking.specialRequests}</p>
                </div>
              )}
            </div>
          </div>

          {/* Booking History */}
          {booking.history && booking.history.length > 0 && (
            <div className="bg-white rounded-lg shadow-lg p-6">
              <h2 className="text-xl font-semibold mb-4">Booking History</h2>
              <div className="space-y-3">
                {booking.history.map((entry, index) => (
                  <div key={index} className="flex items-start border-l-2 border-blue-500 pl-4 py-2">
                    <div className="flex-1">
                      <p className="font-medium">
                        {entry.changeType === 'creation' ? 'Booking Created' :
                         entry.changeType === 'status_change' ? `Status changed to ${entry.newStatus}` :
                         entry.changeType === 'cancellation' ? 'Booking Cancelled' :
                         entry.changeType}
                      </p>
                      {entry.notes && (
                        <p className="text-sm text-gray-600">{entry.notes}</p>
                      )}
                      <p className="text-xs text-gray-500 mt-1">
                        {format(new Date(entry.createdAt), 'dd MMM yyyy, hh:mm a')}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Payment Summary */}
          <div className="bg-white rounded-lg shadow-lg p-6">
            <h2 className="text-xl font-semibold mb-4">Payment Summary</h2>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-gray-600">Base Amount:</span>
                <span>₹{parseFloat(booking.baseAmount).toFixed(2)}</span>
              </div>

              {booking.discountAmount > 0 && (
                <div className="flex justify-between text-green-600">
                  <span>Discount:</span>
                  <span>- ₹{parseFloat(booking.discountAmount).toFixed(2)}</span>
                </div>
              )}

              <div className="flex justify-between">
                <span className="text-gray-600">Tax (GST):</span>
                <span>₹{parseFloat(booking.taxAmount).toFixed(2)}</span>
              </div>

              <div className="flex justify-between">
                <span className="text-gray-600">Service Charge:</span>
                <span>₹{parseFloat(booking.serviceCharge).toFixed(2)}</span>
              </div>

              <div className="border-t pt-2 mt-2">
                <div className="flex justify-between font-bold text-lg">
                  <span>Total Amount:</span>
                  <span className="text-blue-600">₹{parseFloat(booking.totalAmount).toFixed(2)}</span>
                </div>
              </div>

              {booking.securityDeposit > 0 && (
                <div className="flex justify-between text-sm text-gray-600 mt-2">
                  <span>Security Deposit:</span>
                  <span>₹{parseFloat(booking.securityDeposit).toFixed(2)}</span>
                </div>
              )}
            </div>

            {booking.payments && booking.payments.length > 0 && (
              <div className="mt-4 pt-4 border-t">
                <h3 className="font-medium mb-2">Payment Status</h3>
                {booking.payments.map((payment, index) => (
                  <div key={index} className="flex items-center justify-between text-sm mb-2">
                    <div className="flex items-center">
                      <CreditCard className="w-4 h-4 text-gray-400 mr-2" />
                      <span>{payment.paymentMethod}</span>
                    </div>
                    <span className={`px-2 py-1 rounded text-xs ${
                      payment.status === 'completed' ? 'bg-green-100 text-green-800' :
                      payment.status === 'failed' ? 'bg-red-100 text-red-800' :
                      'bg-yellow-100 text-yellow-800'
                    }`}>
                      {payment.status}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Actions */}
          <div className="bg-white rounded-lg shadow-lg p-6">
            <h2 className="text-xl font-semibold mb-4">Actions</h2>
            <div className="space-y-3">
              <button
                onClick={downloadInvoice}
                className="w-full flex items-center justify-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
              >
                <Download className="w-4 h-4 mr-2" />
                Download Invoice
              </button>

              {booking.computed?.canModify && (
                <button
                  className="w-full flex items-center justify-center px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
                >
                  <Edit className="w-4 h-4 mr-2" />
                  Modify Booking
                </button>
              )}

              {booking.computed?.canCancel && (
                <button
                  onClick={() => setShowCancelModal(true)}
                  className="w-full flex items-center justify-center px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700"
                >
                  <XCircle className="w-4 h-4 mr-2" />
                  Cancel Booking
                </button>
              )}
            </div>
          </div>

          {/* Help */}
          <div className="bg-blue-50 rounded-lg p-4">
            <h3 className="font-medium text-blue-900 mb-2">Need Help?</h3>
            <p className="text-sm text-blue-800 mb-3">
              Contact our support team for any assistance
            </p>
            <button className="text-sm text-blue-600 hover:underline">
              Contact Support →
            </button>
          </div>
        </div>
      </div>

      {/* Cancellation Modal */}
      {showCancelModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-md w-full">
            <h3 className="text-xl font-bold mb-4">Cancel Booking</h3>
            <p className="text-gray-600 mb-4">
              Are you sure you want to cancel this booking? Please provide a reason.
            </p>

            <textarea
              value={cancellationReason}
              onChange={(e) => setCancellationReason(e.target.value)}
              rows="4"
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 mb-4"
              placeholder="Enter cancellation reason..."
            />

            <div className="flex space-x-3">
              <button
                onClick={() => setShowCancelModal(false)}
                className="flex-1 px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
              >
                Keep Booking
              </button>
              <button
                onClick={handleCancelBooking}
                className="flex-1 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700"
              >
                Cancel Booking
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default BookingDetails;
