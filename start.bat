@echo off
echo 🚀 Starting CourseVita Event Analytics Server...
echo ================================================

REM Check if .env file exists
if not exist .env (
    echo ⚠️  .env file not found!
    echo 📝 Please create a .env file with the following variables:
    echo MONGODB_URI=mongodb://localhost:27017/coursevita_events
    echo GOOGLE_APPLICATION_CREDENTIALS=./credentials/google-service-account.json
    echo SHEETS_SPREADSHEET_ID=your_spreadsheet_id_here
    echo EVENT_SLUG=dev-summit-2025
    echo.
    echo You can copy from config.template.js for reference.
    echo.
    pause
)

REM Check if node_modules exists
if not exist node_modules (
    echo 📦 Installing dependencies...
    npm install
    echo.
)

REM Check if MongoDB is running (basic check)
echo 🔍 Checking MongoDB connection...
netstat -an | findstr ":27017" >nul
if %errorlevel% equ 0 (
    echo ✅ MongoDB appears to be running on port 27017
) else (
    echo ⚠️  MongoDB may not be running. Please start MongoDB first.
    echo    Visit: https://docs.mongodb.com/manual/installation/
    echo.
    pause
)

REM Run setup if needed
echo.
echo 🔧 Running database setup...
npm run setup

echo.
echo 🧪 Testing database connection...
npm run test:db

echo.
echo 🎯 Starting server...
echo Server will be available at: http://localhost:4000
echo Health check: http://localhost:4000/health
echo Sheets status: http://localhost:4000/api/sheets/status
echo.
echo Press Ctrl+C to stop the server
echo.

REM Start the server
npm run dev
