# CourseVita Event Analytics Server

A Node.js backend server for managing event analytics, ticket sales, and Google Sheets integration.

## Features

- 🎫 Event and ticket management
- 📊 Real-time analytics and metrics
- 🔄 Google Sheets synchronization
- 💳 Payment processing (Razorpay/Stripe)
- 📧 Email notifications
- 🚀 Real-time updates via Socket.IO

## Prerequisites

- Node.js 18+ 
- MongoDB (local or Atlas)
- Google Service Account (for Sheets integration)

## Setup Instructions

### 1. Install Dependencies

```bash
cd server
npm install
```

### 2. Environment Configuration

Create a `.env` file in the server directory with the following variables:

```bash
# Server Configuration
PORT=4000
CLIENT_ORIGIN=http://localhost:5173

# MongoDB Configuration
MONGODB_URI=mongodb://localhost:27017/coursevita_events

# Google Sheets Configuration
GOOGLE_APPLICATION_CREDENTIALS=./credentials/google-service-account.json
SHEETS_SPREADSHEET_ID=your_spreadsheet_id_here
SHEETS_WORKSHEET_NAME=Form Responses 1
SHEETS_POLL_SECONDS=30
SHEETS_SYNC_SECRET=your_sync_secret_here

# Event Configuration
EVENT_SLUG=dev-summit-2025

# Payment Provider Configuration
PAYMENT_PROVIDER=razorpay
RAZORPAY_KEY_ID=your_razorpay_key_id
RAZORPAY_KEY_SECRET=your_razorpay_secret_key

# SMTP Configuration for Email
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your_email@gmail.com
SMTP_PASS=your_app_password
FROM_EMAIL=noreply@example.com
```

### 3. Google Service Account Setup

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create a new project or select existing one
3. Enable Google Sheets API
4. Create a Service Account
5. Download the JSON key file
6. Place it in `server/credentials/google-service-account.json`
7. Share your Google Sheet with the service account email

### 4. Database Setup

#### Option A: Local MongoDB
```bash
# Install MongoDB locally
# Start MongoDB service
mongod

# In another terminal, seed the database
npm run seed
```

#### Option B: MongoDB Atlas
1. Create a cluster on MongoDB Atlas
2. Get your connection string
3. Update `MONGODB_URI` in `.env`
4. Run seed script: `npm run seed`

### 5. Start the Server

```bash
# Development mode with auto-reload
npm run dev

# Production mode
npm start
```

## API Endpoints

### Sheets Integration
- `POST /api/sheets/sync` - Sync Google Sheets data
- `GET /api/sheets/preview` - Preview sheet data
- `GET /api/sheets/status` - Check sync status

### Forms
- `POST /api/forms/submit` - Submit ticket form

### Analytics
- `GET /api/analytics/events/:eventId` - Get event analytics
- `GET /api/analytics/sales/:eventId` - Get sales data

### Payments
- `POST /api/payments/create` - Create payment intent
- `POST /api/payments/webhook` - Payment webhook

## Google Sheets Format

Your Google Sheet should have these columns:
- **Full Name** - Attendee's full name
- **Email** - Attendee's email address
- **Phone** - Phone number (optional)
- **Ticket Type** - Must match event ticket types
- **Quantity** - Number of tickets
- **Event Slug** - Event identifier (optional, defaults to EVENT_SLUG)

## Troubleshooting

### Issue: TicketSale database is empty
**Solution**: Check the following:
1. Ensure Google Sheets API is enabled
2. Verify service account has access to the sheet
3. Check sheet column names match FIELD_MAP in sheets.js
4. Verify EVENT_SLUG exists in database
5. Check server logs for sync errors

### Issue: SyncState updates but no TicketSale records
**Solution**: 
1. Check if Event exists with matching slug
2. Verify ticket type names match exactly
3. Check for validation errors in logs
4. Ensure required fields (email, ticketType) are present

### Issue: MongoDB connection failed
**Solution**:
1. Verify MongoDB is running
2. Check MONGODB_URI format
3. Ensure network access (for Atlas)

### Issue: Google Sheets authentication failed
**Solution**:
1. Verify service account JSON file path
2. Check file permissions
3. Ensure sheet is shared with service account email
4. Verify API is enabled in Google Cloud Console

## Development

### Project Structure
```
server/
├── src/
│   ├── models/          # MongoDB schemas
│   ├── routes/          # API endpoints
│   ├── services/        # Business logic
│   ├── jobs/           # Background tasks
│   └── utils/          # Helper functions
├── credentials/         # Google service account
├── .env                # Environment variables
└── package.json
```

### Adding New Features
1. Create model in `src/models/`
2. Add routes in `src/routes/`
3. Implement business logic in `src/services/`
4. Update `src/app.js` to register new routes

## Monitoring

The server includes comprehensive logging:
- Sync operations and results
- Database operations
- Error tracking
- Performance metrics

Check console output for real-time status updates.

## Security Notes

- Keep service account keys secure
- Use environment variables for sensitive data
- Implement proper authentication for production
- Validate all input data
- Use HTTPS in production

## Support

For issues and questions:
1. Check the troubleshooting section
2. Review server logs
3. Verify configuration
4. Check MongoDB connection
5. Test Google Sheets API access
