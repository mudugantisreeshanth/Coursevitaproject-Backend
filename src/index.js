import http from 'http';
import { createApp } from './app.js';
import { initRealtime } from './services/realtime.js';
import dotenv from 'dotenv';
dotenv.config();
import { connectDB } from './db.js';
import config from './config.js';
import { checkRequiredEnvVars, logEnvStatus } from './utils/envChecker.js';

// 👇 Import Sheets integration
import sheetsRouter from './routes/sheets.js';
import { startSheetsPoller } from './jobs/sheetsPoller.js';

const app = createApp();

// 👇 Register Sheets API routes
app.use('/api/sheets', sheetsRouter);

const server = http.createServer(app);
initRealtime(server, config.clientOrigin);

const start = async () => {
  try {
    // Check environment variables first
    console.log('🔧 Checking environment configuration...');
    if (!checkRequiredEnvVars()) {
      console.error('❌ Environment check failed. Please fix the issues above.');
      process.exit(1);
    }
    
    logEnvStatus();
    
    // Connect to database
    console.log('\n🔌 Connecting to database...');
    await connectDB();
    console.log('✅ Database connected successfully');
    
    // Start server
    server.listen(config.port, () => {
      console.log(`🚀 Server listening on http://localhost:${config.port}`);
      console.log(`📊 Health check: http://localhost:${config.port}/health`);
      console.log(`🔄 Sheets sync: http://localhost:${config.port}/api/sheets/sync`);
    });

    // Start polling Google Sheets after DB + server are ready
    if (process.env.SHEETS_SPREADSHEET_ID) {
      console.log('🔄 Starting Google Sheets poller...');
      startSheetsPoller();
    } else {
      console.log('⚠️  SHEETS_SPREADSHEET_ID not set - Sheets sync disabled');
    }
    
  } catch (error) {
    console.error('❌ Failed to start server:', error.message);
    process.exit(1);
  }
};

start();
