// Copy this file to .env and fill in your actual values
// This is a template showing all required environment variables

export const ENV_TEMPLATE = {
  // Server Configuration
  PORT: 4000,
  CLIENT_ORIGIN: 'http://localhost:5173',

  // MongoDB Configuration
  MONGODB_URI: 'mongodb://localhost:27017/coursevita_events',

  // Google Sheets Configuration
  GOOGLE_APPLICATION_CREDENTIALS: './credentials/google-service-account.json',
  SHEETS_SPREADSHEET_ID: 'your_spreadsheet_id_here',
  SHEETS_WORKSHEET_NAME: 'Form Responses 1',
  SHEETS_POLL_SECONDS: 30,
  SHEETS_SYNC_SECRET: 'your_sync_secret_here',

  // Event Configuration
  EVENT_SLUG: 'dev-summit-2025',

  // Payment Provider Configuration
  PAYMENT_PROVIDER: 'razorpay',
  RAZORPAY_KEY_ID: 'your_razorpay_key_id',
  RAZORPAY_KEY_SECRET: 'your_razorpay_secret_key',

  // Stripe Configuration (if using Stripe)
  STRIPE_SECRET_KEY: 'your_stripe_secret_key',
  STRIPE_WEBHOOK_SECRET: 'your_stripe_webhook_secret',

  // SMTP Configuration for Email
  SMTP_HOST: 'smtp.gmail.com',
  SMTP_PORT: 587,
  SMTP_USER: 'your_email@gmail.com',
  SMTP_PASS: 'your_app_password',
  FROM_EMAIL: 'noreply@example.com'
};
