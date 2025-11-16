# PGPay

PGPay is a comprehensive Payment Gateway Client Management System that allows you to register and manage client details in a database.

## Features

- **Client Registration**: Complete form to register new clients with detailed business information
- **Client Management**: View, filter, and manage all registered clients
- **Database Storage**: All client data is securely stored in MongoDB
- **Responsive Design**: Modern, user-friendly interface that works on all devices
- **Status Management**: Track client status (pending, active, suspended, inactive)

## Tech Stack

### Backend
- Node.js
- Express.js
- MongoDB with Mongoose
- Validator for data validation

### Frontend
- React
- Axios for API calls
- Modern CSS with responsive design

## Project Structure

```
PGPay/
├── server.js                 # Express server entry point
├── package.json              # Backend dependencies
├── .env.example              # Environment variables template
├── models/
│   └── Client.js            # Client database schema
├── controllers/
│   └── clientController.js  # Client business logic
├── routes/
│   └── clientRoutes.js      # API routes
└── client/                  # React frontend
    ├── package.json
    ├── public/
    │   └── index.html
    └── src/
        ├── App.js
        ├── App.css
        ├── index.js
        ├── index.css
        └── components/
            ├── ClientForm.js
            ├── ClientForm.css
            ├── ClientList.js
            └── ClientList.css
```

## Installation

### Prerequisites
- Node.js (v14 or higher)
- MongoDB (local or cloud instance)
- npm or yarn

### Setup Instructions

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd PGPay
   ```

2. **Install backend dependencies**
   ```bash
   npm install
   ```

3. **Install frontend dependencies**
   ```bash
   cd client
   npm install
   cd ..
   ```

   Or install all dependencies at once:
   ```bash
   npm run install-all
   ```

4. **Configure environment variables**
   ```bash
   cp .env.example .env
   ```

   Edit `.env` file with your MongoDB connection string:
   ```
   PORT=5000
   MONGODB_URI=mongodb://localhost:27017/pgpay
   NODE_ENV=development
   ```

5. **Start MongoDB**

   Make sure MongoDB is running on your system. If using local MongoDB:
   ```bash
   mongod
   ```

## Running the Application

### Development Mode

**Option 1: Run backend and frontend separately**

Terminal 1 - Backend:
```bash
npm run dev
```

Terminal 2 - Frontend:
```bash
npm run client
```

**Option 2: Run both concurrently**
```bash
npm run dev-all
```

### Production Mode

Build the frontend:
```bash
cd client
npm run build
cd ..
```

Start the server:
```bash
npm start
```

## Usage

1. Open your browser and navigate to `http://localhost:3000`
2. Click on "Register New Client" tab
3. Fill in the client registration form with all required details
4. Click "Register Client" to save the details to the database
5. View all registered clients in the "View Clients" tab
6. Filter clients by status (pending, active, suspended, inactive)
7. Click "View Details" on any client card to see complete information

## API Endpoints

### Client Routes

- `POST /api/clients` - Create a new client
- `GET /api/clients` - Get all clients (supports pagination and status filtering)
- `GET /api/clients/:id` - Get a single client by ID
- `PUT /api/clients/:id` - Update a client
- `DELETE /api/clients/:id` - Delete a client
- `PATCH /api/clients/:id/status` - Update client status

### Example API Request

**Create a new client:**
```bash
curl -X POST http://localhost:5000/api/clients \
  -H "Content-Type: application/json" \
  -d '{
    "businessName": "Tech Solutions Inc",
    "businessType": "corporation",
    "contactPerson": {
      "firstName": "John",
      "lastName": "Doe",
      "position": "CEO"
    },
    "email": "john@techsolutions.com",
    "phone": "+1-555-0123",
    "address": {
      "street": "123 Main St",
      "city": "San Francisco",
      "state": "CA",
      "zipCode": "94102",
      "country": "USA"
    }
  }'
```

## Client Data Model

The client schema includes the following information:

- **Business Information**: Name, type, registration number, tax ID
- **Contact Person**: First name, last name, position
- **Contact Information**: Email, phone, alternate phone
- **Address**: Street, city, state, ZIP code, country
- **Bank Details**: Bank name, account number, routing number, account type
- **Business Details**: Website, industry type, monthly volume, average transaction amount
- **Metadata**: Status, notes, created/updated timestamps

## Features in Detail

### Client Registration Form
- Comprehensive form with validation
- Organized sections for easy data entry
- Real-time validation
- Success/error messages
- Automatic form reset on successful submission

### Client List View
- Card-based layout for easy scanning
- Status badges with color coding
- Filter by client status
- Pagination support
- Detailed modal view for complete client information

### Status Management
- **Pending**: Newly registered clients awaiting approval
- **Active**: Approved and active clients
- **Suspended**: Temporarily suspended clients
- **Inactive**: Deactivated clients

## Security Considerations

- Input validation on both client and server side
- Email uniqueness enforced at database level
- API secrets excluded from query results
- Environment variables for sensitive configuration
- CORS enabled for frontend-backend communication

## Future Enhancements

- User authentication and authorization
- API key generation for clients
- Transaction history tracking
- Email notifications
- Advanced search and filtering
- Export client data (CSV, PDF)
- Client dashboard with analytics

## Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

## License

ISC

## Support

For issues and questions, please open an issue in the repository.
