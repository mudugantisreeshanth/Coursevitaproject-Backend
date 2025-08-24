# 🚀 Quick Start Guide

Get your CourseVita Event Analytics Server running in 5 minutes!

## Prerequisites
- Node.js 18+ installed
- MongoDB running (local or Atlas)
- Google Service Account (for Sheets integration)

## Option 1: Automated Setup (Recommended)

### Windows
```bash
# Double-click start.bat or run in Command Prompt
start.bat
```

### Mac/Linux
```bash
# Make executable and run
chmod +x start.sh
./start.sh
```

## Option 2: Manual Setup

### 1. Install Dependencies
```bash
cd server
npm install
```

### 2. Create Environment File
Create `.env` file with:
```bash
MONGODB_URI=mongodb://localhost:27017/coursevita_events
GOOGLE_APPLICATION_CREDENTIALS=./credentials/google-service-account.json
SHEETS_SPREADSHEET_ID=your_spreadsheet_id_here
EVENT_SLUG=dev-summit-2025
```

### 3. Setup Database
```bash
npm run setup
```

### 4. Test Connection
```bash
npm run test:db
```

### 5. Start Server
```bash
npm run dev
```

## ✅ Verify It's Working

1. **Server Status**: http://localhost:4000/health
2. **Database Test**: `npm run test:db`
3. **Sheets Status**: http://localhost:4000/api/sheets/status

## 🔧 Test Ticket Creation

```bash
curl -X POST http://localhost:4000/api/sheets/test-sale \
  -H "Content-Type: application/json" \
  -d '{
    "eventSlug": "dev-summit-2025",
    "attendee": {
      "name": "Test User",
      "email": "test@example.com",
      "phone": "1234567890"
    },
    "ticketType": "General",
    "qty": 1
  }'
```

## 🆘 Need Help?

- **Troubleshooting**: See `TROUBLESHOOTING.md`
- **Full Documentation**: See `README.md`
- **Environment Template**: See `config.template.js`

## 🎯 Next Steps

1. Set up Google Service Account
2. Configure your Google Sheet
3. Update environment variables
4. Test Google Sheets sync
5. Integrate with frontend

---

**Server will be running at**: http://localhost:4000
**API Documentation**: Available at each endpoint
**Real-time Updates**: Via Socket.IO
