export function checkRequiredEnvVars() {
  const required = [
    'MONGODB_URI',
    'GOOGLE_APPLICATION_CREDENTIALS'
  ];

  const optional = [
    'SHEETS_SPREADSHEET_ID',
    'SHEETS_WORKSHEET_NAME',
    'SHEETS_SYNC_SECRET',
    'EVENT_SLUG',
    'RAZORPAY_KEY_ID',
    'RAZORPAY_KEY_SECRET',
    'SMTP_HOST',
    'SMTP_USER',
    'SMTP_PASS'
  ];

  const missing = [];
  const warnings = [];

  // Check required variables
  for (const varName of required) {
    if (!process.env[varName]) {
      missing.push(varName);
    }
  }

  // Check optional variables and warn if missing
  for (const varName of optional) {
    if (!process.env[varName]) {
      warnings.push(varName);
    }
  }

  // Log results
  if (missing.length > 0) {
    console.error('❌ Missing required environment variables:');
    missing.forEach(varName => {
      console.error(`   - ${varName}`);
    });
    console.error('\nPlease set these variables in your .env file');
    return false;
  }

  if (warnings.length > 0) {
    console.warn('⚠️  Missing optional environment variables:');
    warnings.forEach(varName => {
      console.warn(`   - ${varName}`);
    });
    console.warn('\nThese are optional but recommended for full functionality');
  }

  console.log('✅ All required environment variables are set');
  return true;
}

export function logEnvStatus() {
  console.log('\n🔧 Environment Configuration Status:');
  console.log(`   MongoDB URI: ${process.env.MONGODB_URI ? '✅ Set' : '❌ Missing'}`);
  console.log(`   Google Credentials: ${process.env.GOOGLE_APPLICATION_CREDENTIALS ? '✅ Set' : '❌ Missing'}`);
  console.log(`   Sheets ID: ${process.env.SHEETS_SPREADSHEET_ID ? '✅ Set' : '⚠️  Not Set'}`);
  console.log(`   Event Slug: ${process.env.EVENT_SLUG ? '✅ Set' : '⚠️  Not Set'}`);
  console.log(`   Payment Provider: ${process.env.PAYMENT_PROVIDER || 'razorpay'}`);
  console.log(`   SMTP: ${process.env.SMTP_HOST ? '✅ Configured' : '⚠️  Not Configured'}`);
}
