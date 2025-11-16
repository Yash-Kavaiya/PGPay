# PGPay - Comprehensive Booking Management System

A feature-rich booking management system for PG (Paying Guest) accommodations with advanced booking capabilities, payment integration, and analytics.

## Features

### 🎯 Core Booking Features
- **Multi-step booking process** with comprehensive validation
- **Real-time availability checking** to prevent double bookings
- **Dynamic pricing** based on duration, seasons, and special rules
- **Flexible booking options** (daily, weekly, monthly)
- **Group booking support** with multiple guest management
- **Advance booking** with customizable lead times

### 💳 Payment Integration
- **Multiple payment gateways** (Razorpay, Stripe)
- **Partial payments** and installment support
- **Security deposit** handling with automated refunds
- **Refund processing** with configurable policies
- **Invoice generation** and receipt management
- **Payment reminders** and tracking

### 📊 Detailed Booking Information
- Customer details with KYC verification
- Room/property selection with preferences
- Check-in/check-out timestamp tracking
- Guest count and composition
- Special requirements and notes
- Emergency contact information
- Vehicle details storage
- ID proof management

### 🔄 Status Tracking & History
- **Complete booking lifecycle**: Pending → Confirmed → Checked-in → Checked-out → Completed
- Cancellation workflow with refund calculation
- Modification and extension requests
- Early checkout handling
- Full audit trail and history tracking

### 📧 Notifications System
- Email confirmations with detailed templates
- SMS alerts for booking updates
- WhatsApp integration for updates
- In-app notifications
- Reminder system (24h before check-in)
- Payment due reminders

### 📈 Reports & Analytics
- Occupancy rate tracking
- Revenue analytics and trends
- Booking pattern analysis
- Customer analytics and insights
- Cancellation patterns
- Popular time slots identification
- Export to Excel/PDF

### 🎁 Additional Features
- Review and rating system
- Loyalty program integration
- Discount code management
- Seasonal pricing rules
- Blackout dates configuration
- Minimum stay requirements
- Terms and conditions acceptance

## Technology Stack

### Backend
- **Runtime**: Node.js with Express.js
- **Database**: PostgreSQL with advanced schema
- **ORM**: Sequelize
- **Authentication**: JWT-based auth
- **Payment**: Razorpay & Stripe SDKs
- **Email**: Nodemailer with SMTP
- **SMS**: Twilio
- **Queue**: Bull with Redis
- **File Storage**: AWS S3 compatible

### Frontend
- **Framework**: React 18+
- **UI Library**: Tailwind CSS
- **Forms**: React Hook Form with Zod validation
- **State Management**: Zustand
- **HTTP Client**: Axios with React Query
- **Charts**: Recharts
- **Date Handling**: date-fns
- **Icons**: Lucide React
- **Notifications**: React Toastify

## Project Structure

```
PGPay/
├── backend/
│   ├── src/
│   │   ├── controllers/
│   │   │   └── bookingController.js
│   │   ├── models/
│   │   │   └── Booking.js
│   │   ├── routes/
│   │   │   └── bookings.js
│   │   ├── services/
│   │   │   ├── NotificationService.js
│   │   │   └── PaymentService.js
│   │   ├── middleware/
│   │   ├── config/
│   │   └── server.js
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── BookingForm.jsx
│   │   │   ├── BookingDetails.jsx
│   │   │   └── BookingAnalytics.jsx
│   │   ├── pages/
│   │   ├── hooks/
│   │   ├── utils/
│   │   └── App.jsx
│   └── package.json
├── database/
│   └── schema.sql
└── docs/
    └── BOOKING_SYSTEM.md
```

## Database Schema

### Key Tables
- **users** - User/customer management with KYC
- **properties** - PG properties and accommodations
- **rooms** - Individual room inventory
- **bookings** - Main booking records
- **booking_history** - Audit trail
- **payments** - Payment transactions
- **notifications** - Communication logs
- **reviews** - Customer feedback
- **discount_codes** - Promotional offers
- **pricing_rules** - Dynamic pricing
- **availability_calendar** - Room availability

## Installation

### Backend Setup

```bash
cd backend
npm install

# Configure environment variables
cp .env.example .env
# Edit .env with your credentials

# Run database migrations
npm run migrate

# Seed sample data (optional)
npm run seed

# Start development server
npm run dev
```

### Frontend Setup

```bash
cd frontend
npm install

# Configure environment variables
cp .env.example .env

# Start development server
npm run dev
```

## Environment Variables

### Backend (.env)
```env
# Database
DATABASE_URL=postgresql://user:password@localhost:5432/pgpay
DB_HOST=localhost
DB_PORT=5432
DB_NAME=pgpay
DB_USER=your_user
DB_PASSWORD=your_password

# JWT
JWT_SECRET=your_jwt_secret
JWT_EXPIRES_IN=7d

# Razorpay
RAZORPAY_KEY_ID=your_razorpay_key_id
RAZORPAY_KEY_SECRET=your_razorpay_key_secret

# Stripe
STRIPE_SECRET_KEY=your_stripe_secret_key
STRIPE_PUBLISHABLE_KEY=your_stripe_publishable_key

# Email (SMTP)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your_email@gmail.com
SMTP_PASSWORD=your_app_password
SMTP_FROM=noreply@pgpay.com

# Twilio (SMS/WhatsApp)
TWILIO_ACCOUNT_SID=your_twilio_sid
TWILIO_AUTH_TOKEN=your_twilio_token
TWILIO_PHONE_NUMBER=+1234567890

# AWS S3
AWS_ACCESS_KEY_ID=your_aws_key
AWS_SECRET_ACCESS_KEY=your_aws_secret
AWS_REGION=us-east-1
AWS_S3_BUCKET=pgpay-documents

# Redis
REDIS_HOST=localhost
REDIS_PORT=6379

# App
NODE_ENV=development
PORT=5000
```

### Frontend (.env)
```env
VITE_API_URL=http://localhost:5000/api
VITE_RAZORPAY_KEY_ID=your_razorpay_key_id
VITE_STRIPE_PUBLISHABLE_KEY=your_stripe_publishable_key
```

## API Endpoints

### Bookings
- `POST /api/bookings` - Create new booking
- `GET /api/bookings/:id` - Get booking details
- `GET /api/bookings` - Search/filter bookings
- `PATCH /api/bookings/:id/status` - Update booking status
- `POST /api/bookings/:id/cancel` - Cancel booking
- `POST /api/bookings/:id/extend` - Extend booking
- `POST /api/bookings/:id/check-in` - Check-in
- `POST /api/bookings/:id/check-out` - Check-out
- `GET /api/bookings/:id/invoice` - Get invoice
- `GET /api/bookings/analytics/summary` - Get analytics

### Payments
- `POST /api/payments/create-order` - Create payment order
- `POST /api/payments/verify` - Verify payment
- `POST /api/payments/refund` - Process refund

## Usage Examples

### Creating a Booking

```javascript
const bookingData = {
  userId: 'uuid',
  propertyId: 'uuid',
  roomId: 'uuid',
  checkInDate: '2024-01-15',
  checkOutDate: '2024-01-20',
  numberOfGuests: 2,
  primaryGuestName: 'John Doe',
  primaryGuestPhone: '9876543210',
  primaryGuestEmail: 'john@example.com',
  specialRequests: 'Early check-in if possible',
  termsAccepted: true
};

const response = await fetch('/api/bookings', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${token}`
  },
  body: JSON.stringify(bookingData)
});
```

### Processing Payment

```javascript
const paymentData = {
  bookingId: 'uuid',
  gateway: 'razorpay',
  amount: 5000
};

// Create order
const order = await fetch('/api/payments/create-order', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(paymentData)
});

// After payment completion, verify
await fetch('/api/payments/verify', {
  method: 'POST',
  body: JSON.stringify(verificationData)
});
```

## Key Features Implementation

### 1. Booking Validation
- Date overlap checking
- Room availability validation
- Guest count vs room capacity
- Minimum/maximum stay requirements
- Advance booking limits

### 2. Dynamic Pricing
- Base price per night/month
- Seasonal pricing rules
- Duration-based discounts
- Weekend/weekday pricing
- Special event pricing
- Discount code application

### 3. Cancellation Policy
- Time-based refund percentage
- Configurable cancellation windows
- Automated refund processing
- Cancellation fee calculation

### 4. Notification Templates
- Booking confirmation
- Payment receipt
- Check-in reminder
- Check-out reminder
- Cancellation confirmation
- Payment due reminder
- Review request

## Development

### Running Tests
```bash
# Backend tests
cd backend
npm test

# Frontend tests
cd frontend
npm test
```

### Building for Production
```bash
# Backend
cd backend
npm run build

# Frontend
cd frontend
npm run build
```

## Security Features
- JWT authentication
- Password hashing with bcrypt
- SQL injection prevention (Sequelize ORM)
- XSS protection (input sanitization)
- CORS configuration
- Rate limiting
- Helmet.js security headers
- Environment variable protection

## Performance Optimizations
- Database indexing on frequently queried fields
- Redis caching for availability checks
- Background job processing with Bull
- Pagination for list endpoints
- Lazy loading in frontend
- Image optimization
- CDN for static assets

## Contributing
1. Fork the repository
2. Create a feature branch
3. Commit your changes
4. Push to the branch
5. Create a Pull Request

## License
MIT License

## Support
For support, email support@pgpay.com or create an issue in the repository.

## Roadmap
- [ ] Mobile app (React Native)
- [ ] Multi-language support
- [ ] Advanced analytics dashboard
- [ ] Integration with property management systems
- [ ] AI-based pricing recommendations
- [ ] Virtual tour integration
- [ ] Chatbot for customer support
- [ ] Loyalty rewards program
- [ ] Referral system
- [ ] Social media integration

---

**Built with ❤️ for the PG accommodation industry**
