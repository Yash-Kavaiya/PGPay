import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import DatePicker from 'react-datepicker';
import { toast } from 'react-toastify';
import { Calendar, Users, CreditCard, FileText, Car } from 'lucide-react';
import 'react-datepicker/dist/react-datepicker.css';

// Validation schema
const bookingSchema = z.object({
  propertyId: z.string().uuid('Invalid property'),
  roomId: z.string().uuid('Invalid room'),
  checkInDate: z.date({ required_error: 'Check-in date is required' }),
  checkOutDate: z.date({ required_error: 'Check-out date is required' }),
  numberOfGuests: z.number().min(1, 'At least 1 guest required').max(10),
  primaryGuestName: z.string().min(2, 'Name must be at least 2 characters'),
  primaryGuestPhone: z.string().regex(/^[0-9]{10}$/, 'Invalid phone number'),
  primaryGuestEmail: z.string().email('Invalid email address'),
  specialRequests: z.string().optional(),
  purposeOfStay: z.string().optional(),
  vehicleNumber: z.string().optional(),
  vehicleType: z.string().optional(),
  termsAccepted: z.boolean().refine(val => val === true, {
    message: 'You must accept the terms and conditions'
  })
});

const BookingForm = ({ propertyId, roomId, roomDetails, onSuccess }) => {
  const [step, setStep] = useState(1);
  const [checkInDate, setCheckInDate] = useState(null);
  const [checkOutDate, setCheckOutDate] = useState(null);
  const [pricing, setPricing] = useState(null);
  const [loading, setLoading] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
    setValue,
    watch
  } = useForm({
    resolver: zodResolver(bookingSchema),
    defaultValues: {
      propertyId,
      roomId,
      numberOfGuests: 1,
      termsAccepted: false
    }
  });

  const numberOfGuests = watch('numberOfGuests');

  // Calculate pricing when dates change
  const calculatePricing = async (checkIn, checkOut) => {
    if (!checkIn || !checkOut) return;

    try {
      const response = await fetch('/api/bookings/calculate-price', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          roomId,
          checkInDate: checkIn.toISOString().split('T')[0],
          checkOutDate: checkOut.toISOString().split('T')[0],
          numberOfGuests
        })
      });

      const data = await response.json();
      setPricing(data.pricing);
    } catch (error) {
      toast.error('Failed to calculate pricing');
    }
  };

  const handleCheckInChange = (date) => {
    setCheckInDate(date);
    setValue('checkInDate', date);
    if (checkOutDate) {
      calculatePricing(date, checkOutDate);
    }
  };

  const handleCheckOutChange = (date) => {
    setCheckOutDate(date);
    setValue('checkOutDate', date);
    if (checkInDate) {
      calculatePricing(checkInDate, date);
    }
  };

  const onSubmit = async (data) => {
    setLoading(true);

    try {
      const bookingData = {
        ...data,
        checkInDate: checkInDate.toISOString().split('T')[0],
        checkOutDate: checkOutDate.toISOString().split('T')[0],
        vehicleDetails: data.vehicleNumber ? {
          number: data.vehicleNumber,
          type: data.vehicleType
        } : null
      };

      const response = await fetch('/api/bookings', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify(bookingData)
      });

      const result = await response.json();

      if (result.success) {
        toast.success('Booking created successfully!');
        onSuccess?.(result.data);
      } else {
        toast.error(result.error || 'Failed to create booking');
      }
    } catch (error) {
      toast.error('An error occurred while creating the booking');
      console.error('Booking error:', error);
    } finally {
      setLoading(false);
    }
  };

  const nextStep = () => setStep(step + 1);
  const prevStep = () => setStep(step - 1);

  return (
    <div className="max-w-4xl mx-auto p-6 bg-white rounded-lg shadow-lg">
      <div className="mb-8">
        <h2 className="text-3xl font-bold text-gray-900 mb-2">
          Book Your Stay
        </h2>
        <p className="text-gray-600">
          Complete the form below to reserve your room
        </p>
      </div>

      {/* Progress Indicator */}
      <div className="mb-8">
        <div className="flex items-center justify-between">
          {['Dates', 'Guest Details', 'Additional Info', 'Review'].map((label, idx) => (
            <div key={idx} className="flex items-center">
              <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                step > idx + 1 ? 'bg-green-500 text-white' :
                step === idx + 1 ? 'bg-blue-600 text-white' :
                'bg-gray-200 text-gray-600'
              }`}>
                {step > idx + 1 ? '✓' : idx + 1}
              </div>
              <span className={`ml-2 text-sm ${step === idx + 1 ? 'font-semibold' : ''}`}>
                {label}
              </span>
              {idx < 3 && (
                <div className={`w-16 h-1 mx-2 ${
                  step > idx + 1 ? 'bg-green-500' : 'bg-gray-200'
                }`} />
              )}
            </div>
          ))}
        </div>
      </div>

      <form onSubmit={handleSubmit(onSubmit)}>
        {/* Step 1: Dates and Occupancy */}
        {step === 1 && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  <Calendar className="inline w-4 h-4 mr-2" />
                  Check-in Date
                </label>
                <DatePicker
                  selected={checkInDate}
                  onChange={handleCheckInChange}
                  minDate={new Date()}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  dateFormat="dd/MM/yyyy"
                  placeholderText="Select check-in date"
                />
                {errors.checkInDate && (
                  <p className="text-red-500 text-sm mt-1">{errors.checkInDate.message}</p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  <Calendar className="inline w-4 h-4 mr-2" />
                  Check-out Date
                </label>
                <DatePicker
                  selected={checkOutDate}
                  onChange={handleCheckOutChange}
                  minDate={checkInDate || new Date()}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  dateFormat="dd/MM/yyyy"
                  placeholderText="Select check-out date"
                />
                {errors.checkOutDate && (
                  <p className="text-red-500 text-sm mt-1">{errors.checkOutDate.message}</p>
                )}
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                <Users className="inline w-4 h-4 mr-2" />
                Number of Guests
              </label>
              <input
                type="number"
                {...register('numberOfGuests', { valueAsNumber: true })}
                min="1"
                max="10"
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              />
              {errors.numberOfGuests && (
                <p className="text-red-500 text-sm mt-1">{errors.numberOfGuests.message}</p>
              )}
            </div>

            {pricing && (
              <div className="bg-blue-50 p-4 rounded-lg">
                <h3 className="font-semibold text-lg mb-2">Price Breakdown</h3>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span>Base Amount:</span>
                    <span>₹{pricing.baseAmount}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Tax (12%):</span>
                    <span>₹{pricing.taxAmount}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Service Charge:</span>
                    <span>₹{pricing.serviceCharge}</span>
                  </div>
                  <div className="flex justify-between font-bold text-lg border-t pt-2">
                    <span>Total:</span>
                    <span>₹{pricing.totalAmount}</span>
                  </div>
                  <div className="flex justify-between text-gray-600">
                    <span>Security Deposit (Refundable):</span>
                    <span>₹{pricing.securityDeposit}</span>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Step 2: Guest Details */}
        {step === 2 && (
          <div className="space-y-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Full Name
              </label>
              <input
                type="text"
                {...register('primaryGuestName')}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                placeholder="Enter your full name"
              />
              {errors.primaryGuestName && (
                <p className="text-red-500 text-sm mt-1">{errors.primaryGuestName.message}</p>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Phone Number
                </label>
                <input
                  type="tel"
                  {...register('primaryGuestPhone')}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  placeholder="10-digit mobile number"
                />
                {errors.primaryGuestPhone && (
                  <p className="text-red-500 text-sm mt-1">{errors.primaryGuestPhone.message}</p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Email Address
                </label>
                <input
                  type="email"
                  {...register('primaryGuestEmail')}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  placeholder="your.email@example.com"
                />
                {errors.primaryGuestEmail && (
                  <p className="text-red-500 text-sm mt-1">{errors.primaryGuestEmail.message}</p>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Step 3: Additional Information */}
        {step === 3 && (
          <div className="space-y-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Purpose of Stay
              </label>
              <select
                {...register('purposeOfStay')}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              >
                <option value="">Select purpose</option>
                <option value="Business">Business</option>
                <option value="Leisure">Leisure</option>
                <option value="Education">Education</option>
                <option value="Medical">Medical</option>
                <option value="Other">Other</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                <FileText className="inline w-4 h-4 mr-2" />
                Special Requests
              </label>
              <textarea
                {...register('specialRequests')}
                rows="4"
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                placeholder="Any special requirements or requests..."
              />
            </div>

            <div className="border-t pt-4">
              <h3 className="font-medium mb-4 flex items-center">
                <Car className="w-5 h-5 mr-2" />
                Vehicle Information (Optional)
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Vehicle Type
                  </label>
                  <select
                    {...register('vehicleType')}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="">Select type</option>
                    <option value="2-Wheeler">2-Wheeler</option>
                    <option value="4-Wheeler">4-Wheeler</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Vehicle Number
                  </label>
                  <input
                    type="text"
                    {...register('vehicleNumber')}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                    placeholder="XX-00-XX-0000"
                  />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Step 4: Review and Confirm */}
        {step === 4 && (
          <div className="space-y-6">
            <div className="bg-gray-50 p-6 rounded-lg">
              <h3 className="font-semibold text-lg mb-4">Booking Summary</h3>

              <div className="space-y-3">
                <div className="flex justify-between">
                  <span className="text-gray-600">Check-in:</span>
                  <span className="font-medium">
                    {checkInDate?.toLocaleDateString('en-IN')}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Check-out:</span>
                  <span className="font-medium">
                    {checkOutDate?.toLocaleDateString('en-IN')}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Number of Guests:</span>
                  <span className="font-medium">{numberOfGuests}</span>
                </div>
                <div className="flex justify-between border-t pt-3">
                  <span className="text-gray-600">Total Amount:</span>
                  <span className="font-bold text-xl text-blue-600">
                    ₹{pricing?.totalAmount}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex items-start">
              <input
                type="checkbox"
                {...register('termsAccepted')}
                className="mt-1 mr-3"
              />
              <label className="text-sm text-gray-700">
                I agree to the{' '}
                <a href="/terms" className="text-blue-600 hover:underline">
                  Terms and Conditions
                </a>{' '}
                and{' '}
                <a href="/privacy" className="text-blue-600 hover:underline">
                  Privacy Policy
                </a>
              </label>
            </div>
            {errors.termsAccepted && (
              <p className="text-red-500 text-sm">{errors.termsAccepted.message}</p>
            )}

            <div className="bg-yellow-50 border-l-4 border-yellow-400 p-4">
              <p className="text-sm text-yellow-800">
                <strong>Note:</strong> Your booking will be confirmed after successful payment.
                You will receive a confirmation email with booking details.
              </p>
            </div>
          </div>
        )}

        {/* Navigation Buttons */}
        <div className="flex justify-between mt-8">
          {step > 1 && (
            <button
              type="button"
              onClick={prevStep}
              className="px-6 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
            >
              Previous
            </button>
          )}

          {step < 4 ? (
            <button
              type="button"
              onClick={nextStep}
              className="ml-auto px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
              disabled={!checkInDate || !checkOutDate}
            >
              Next
            </button>
          ) : (
            <button
              type="submit"
              disabled={loading}
              className="ml-auto px-8 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:bg-gray-400 font-semibold"
            >
              {loading ? 'Processing...' : 'Confirm & Pay'}
            </button>
          )}
        </div>
      </form>
    </div>
  );
};

export default BookingForm;
