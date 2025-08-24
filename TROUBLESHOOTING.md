# Troubleshooting Guide - TicketSale Database Issue

## Problem Description
The SyncState database is updating with the number of entries, but the TicketSale database is not updating with attendee data. MongoDB space appears empty.

## Root Causes & Solutions

### 1. Event Model Mismatch
**Problem**: The Event model in the database doesn't match what the sheets sync is looking for.

**Solution**: 
```bash
# Run the setup script to create proper events
npm run setup

# Or manually seed the database
npm run seed
```

**Verify**: Check if events exist with the correct slug:
```bash
# Test database connection and models
npm run test:db
```

### 2. Missing Environment Variables
**Problem**: Required environment variables are not set.

**Solution**: Create a `.env` file with:
```bash
MONGODB_URI=mongodb://localhost:27017/coursevita_events
GOOGLE_APPLICATION_CREDENTIALS=./credentials/google-service-account.json
SHEETS_SPREADSHEET_ID=your_actual_spreadsheet_id
EVENT_SLUG=dev-summit-2025
```

**Verify**: The server will show environment status on startup.

### 3. Google Sheets Column Mismatch
**Problem**: Column names in Google Sheets don't match the expected format.

**Required Columns**:
- `Full Name` → maps to `attendee.name`
- `Email` → maps to `attendee.email`
- `Phone` → maps to `attendee.phone`
- `Ticket Type` → maps to `ticketType`
- `Quantity` → maps to `qty`
- `Event Slug` → maps to `eventSlug` (optional)

**Solution**: Ensure your Google Sheet has exactly these column headers.

### 4. Ticket Type Validation Failure
**Problem**: Ticket types in the sheet don't match the event's ticket types.

**Solution**: 
1. Check what ticket types exist in your event:
```bash
# Use the test endpoint to see available ticket types
curl http://localhost:4000/api/sheets/status
```

2. Ensure Google Sheet ticket types match exactly (case-sensitive):
   - `General` ✅
   - `general` ❌
   - `VIP` ✅
   - `vip` ❌

### 5. Missing Required Fields
**Problem**: Rows in Google Sheets are missing required fields.

**Required Fields**:
- `Email` (must be present and valid)
- `Ticket Type` (must match event ticket types)

**Solution**: 
1. Check your Google Sheet for empty rows
2. Ensure all rows have email and ticket type
3. Remove or fill incomplete rows

## Step-by-Step Debugging

### Step 1: Check Server Status
```bash
# Start the server
npm run dev

# Look for these messages:
# ✅ Database connected successfully
# ✅ All required environment variables are set
# 🔄 Starting Google Sheets poller...
```

### Step 2: Test Database Connection
```bash
# Test if models are working
npm run test:db

# Expected output:
# ✅ Database connected successfully
# 📅 Found X events in database
# 🎫 Found X ticket sales in database
```

### Step 3: Test Manual Ticket Creation
```bash
# Create a test ticket sale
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

**Expected Response**:
```json
{
  "success": true,
  "message": "Test ticket sale created successfully",
  "sale": { ... }
}
```

### Step 4: Check Google Sheets Integration
```bash
# Preview sheet data
curl http://localhost:4000/api/sheets/preview

# Check sync status
curl http://localhost:4000/api/sheets/status
```

### Step 5: Test Manual Sync
```bash
# Trigger manual sync
curl -X POST http://localhost:4000/api/sheets/sync
```

## Common Error Messages & Solutions

### "Event not found: [slug]"
**Solution**: Run `npm run setup` to create events, or check your `EVENT_SLUG` environment variable.

### "Invalid ticket type [type] for event [slug]"
**Solution**: Check what ticket types exist in your event and ensure Google Sheet matches exactly.

### "Not enough tickets left"
**Solution**: Check ticket capacity in your event configuration.

### "Missing required fields (email/ticketType)"
**Solution**: Ensure all rows in Google Sheets have email and ticket type filled.

### "Unauthorized sync"
**Solution**: Set `SHEETS_SYNC_SECRET` in your `.env` file or remove the secret requirement.

## Verification Checklist

- [ ] MongoDB is running and accessible
- [ ] `.env` file exists with required variables
- [ ] Events exist in database with correct slugs
- [ ] Google Sheets has correct column headers
- [ ] Google Sheets data is properly formatted
- [ ] Service account has access to the sheet
- [ ] Server starts without errors
- [ ] Manual ticket creation works
- [ ] Google Sheets preview shows data
- [ ] Sync endpoint responds without errors

## Still Having Issues?

1. **Check Server Logs**: Look for error messages in the console
2. **Verify Data Flow**: Use the test endpoints to isolate the problem
3. **Check MongoDB**: Use MongoDB Compass or shell to inspect collections
4. **Test with Sample Data**: Create a simple test sheet with minimal data
5. **Review Environment**: Ensure all variables are set correctly

## Quick Fix Commands

```bash
# Reset and setup everything
npm run setup

# Test database
npm run test:db

# Start server
npm run dev

# In another terminal, test endpoints
curl http://localhost:4000/health
curl http://localhost:4000/api/sheets/status
```
