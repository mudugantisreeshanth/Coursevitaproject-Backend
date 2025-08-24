# 🚀 Google Integration Setup Guide

This guide will help you set up Google Forms, Sheets, and Drive integration for CourseVita.

## Prerequisites

- Google Cloud Platform account
- Google Workspace account (for Forms API access)
- Node.js backend running

## Step 1: Google Cloud Platform Setup

### 1.1 Create a New Project
1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Click "Select a project" → "New Project"
3. Name: `CourseVita Events` (or your preferred name)
4. Click "Create"

### 1.2 Enable Required APIs
In your project, enable these APIs:
- **Google Forms API** (required for creating forms)
- **Google Sheets API** (required for reading responses)
- **Google Drive API** (required for file management)

**To enable:**
1. Go to "APIs & Services" → "Library"
2. Search for each API and click "Enable"

### 1.3 Create Service Account
1. Go to "APIs & Services" → "Credentials"
2. Click "Create Credentials" → "Service Account"
3. Fill in:
   - **Service account name**: `coursevita-forms`
   - **Description**: `Service account for CourseVita Google Forms integration`
4. Click "Create and Continue"
5. Skip role assignment (click "Continue")
6. Click "Done"

### 1.4 Generate Service Account Key
1. Click on your service account name
2. Go to "Keys" tab
3. Click "Add Key" → "Create new key"
4. Choose "JSON" format
5. Click "Create"
6. Download the JSON file

### 1.5 Configure Service Account Permissions
1. Copy the service account email from the JSON file
2. Add this email to your `.env` file:
   ```bash
   GOOGLE_SERVICE_ACCOUNT_EMAIL=your-service-account@project.iam.gserviceaccount.com
   ```

## Step 2: Environment Configuration

### 2.1 Update .env File
Add these variables to your `.env` file:

```bash
# Google Integration
GOOGLE_APPLICATION_CREDENTIALS=./credentials/google-service-account.json
GOOGLE_SERVICE_ACCOUNT_EMAIL=your-service-account@project.iam.gserviceaccount.com

# Sheets Sync (optional - for legacy sheets)
SHEETS_SPREADSHEET_ID=your_spreadsheet_id_here
SHEETS_WORKSHEET_NAME=Form Responses 1
SHEETS_SYNC_SECRET=your_sync_secret_here
SHEETS_POLL_SECONDS=30
```

### 2.2 Place Service Account Key
1. Create `credentials` folder in your server directory
2. Place the downloaded JSON file as `google-service-account.json`
3. Ensure the file path matches `GOOGLE_APPLICATION_CREDENTIALS`

## Step 3: Google Apps Script Setup

### 3.1 Create Google Apps Script
1. Go to [Google Apps Script](https://script.google.com/)
2. Click "New Project"
3. Replace the default code with the content from `gscripts/form_webhook.gs`

### 3.2 Configure the Script
Update these values in the script:
```javascript
const BACKEND_URL = 'https://your-backend-domain.com'; // Your backend URL
const SYNC_SECRET = 'your_sync_secret_here'; // Same as SHEETS_SYNC_SECRET
```

### 3.3 Deploy the Script
1. Click "Deploy" → "New deployment"
2. Choose "Web app" as type
3. Set access to "Anyone"
4. Click "Deploy"
5. Authorize the script when prompted

### 3.4 Set Up Form Trigger
1. In the Apps Script editor, run the `setup()` function
2. This will create a trigger that runs when forms are submitted
3. Check the execution log for success messages

## Step 4: Testing the Integration

### 4.1 Test Backend Connection
```bash
# Test if your backend is accessible
curl http://localhost:4000/health
```

### 4.2 Test Google Forms Creation
```bash
# Create a test event with Google Form
curl -X POST http://localhost:4000/api/events \
  -H "Content-Type: application/json" \
  -d '{
    "hostId": "test_host",
    "name": "Test Event",
    "slug": "test-event",
    "startsAt": "2025-12-25T10:00:00Z",
    "endsAt": "2025-12-25T18:00:00Z",
    "ticketTypes": [
      {"name": "General", "price": 100, "currency": "INR", "capacity": 50}
    ]
  }'
```

### 4.3 Test Form Response Processing
1. Submit a test response to your Google Form
2. Check backend logs for processing
3. Verify ticket sale is created in MongoDB

## Step 5: Troubleshooting

### Common Issues

#### 1. "Service account not found" Error
**Solution**: Check that `GOOGLE_APPLICATION_CREDENTIALS` path is correct and file exists.

#### 2. "API not enabled" Error
**Solution**: Ensure all required APIs are enabled in Google Cloud Console.

#### 3. "Permission denied" Error
**Solution**: 
- Verify service account has correct permissions
- Check if the service account email is added to your Google Sheets/Forms

#### 4. Forms API Access Denied
**Solution**: 
- Google Forms API requires Google Workspace account
- Personal Gmail accounts may not have access
- Consider using Google Sheets API as alternative

### Alternative: Google Sheets Only Integration

If you can't access Google Forms API, you can still use Google Sheets:

1. Create a Google Sheet manually
2. Set up a Google Form that saves to this sheet
3. Use the existing sheets sync functionality
4. Update your `.env` with the sheet ID

## Step 6: Production Deployment

### 6.1 Update URLs
- Change `BACKEND_URL` to your production domain
- Update `GOOGLE_APPLICATION_CREDENTIALS` path
- Use environment-specific service accounts

### 6.2 Security Considerations
- Keep service account keys secure
- Use environment variables for all secrets
- Implement proper authentication
- Use HTTPS in production

### 6.3 Monitoring
- Set up logging for form submissions
- Monitor API quotas and usage
- Set up alerts for failed syncs

## API Endpoints Reference

### Events API
- `GET /api/events` - List all events with ticket counts
- `GET /api/events/:id` - Get specific event details
- `GET /api/events/:id/tickets` - Get event ticket statistics
- `POST /api/events` - Create event with Google Form
- `POST /api/events/:id/create-form` - Create Google Form for existing event

### Sheets Sync API
- `POST /api/sheets/sync` - Sync Google Sheets data
- `GET /api/sheets/status` - Check sync status
- `GET /api/sheets/preview` - Preview sheet data

## Real-time Updates

The system uses Socket.IO for real-time updates:
- **Event**: `tickets:update` - When ticket counts change
- **Event**: `ticket:sold` - When new ticket is sold
- **Event**: `event:updated` - When event is modified

## Support

For issues:
1. Check Google Cloud Console for API quotas
2. Verify service account permissions
3. Check backend logs for errors
4. Test with the provided test endpoints
