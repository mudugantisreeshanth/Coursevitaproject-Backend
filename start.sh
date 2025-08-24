#!/bin/bash

echo "🚀 Starting CourseVita Event Analytics Server..."
echo "================================================"

# Check if .env file exists
if [ ! -f .env ]; then
    echo "⚠️  .env file not found!"
    echo "📝 Creating .env.example for reference..."
    echo ""
    echo "Please create a .env file with the following variables:"
    echo "MONGODB_URI=mongodb://localhost:27017/coursevita_events"
    echo "GOOGLE_APPLICATION_CREDENTIALS=./credentials/google-service-account.json"
    echo "SHEETS_SPREADSHEET_ID=your_spreadsheet_id_here"
    echo "EVENT_SLUG=dev-summit-2025"
    echo ""
    echo "You can copy from config.template.js for reference."
    echo ""
    read -p "Press Enter to continue with setup..."
fi

# Check if node_modules exists
if [ ! -d "node_modules" ]; then
    echo "📦 Installing dependencies..."
    npm install
    echo ""
fi

# Check if MongoDB is running (basic check)
echo "🔍 Checking MongoDB connection..."
if command -v mongod &> /dev/null; then
    if pgrep -x "mongod" > /dev/null; then
        echo "✅ MongoDB is running"
    else
        echo "⚠️  MongoDB is not running. Please start MongoDB first:"
        echo "   mongod"
        echo ""
        read -p "Press Enter after starting MongoDB..."
    fi
else
    echo "⚠️  MongoDB not found. Please install MongoDB first."
    echo "   Visit: https://docs.mongodb.com/manual/installation/"
    echo ""
    read -p "Press Enter to continue..."
fi

# Run setup if needed
echo ""
echo "🔧 Running database setup..."
npm run setup

echo ""
echo "🧪 Testing database connection..."
npm run test:db

echo ""
echo "🎯 Starting server..."
echo "Server will be available at: http://localhost:4000"
echo "Health check: http://localhost:4000/health"
echo "Sheets status: http://localhost:4000/api/sheets/status"
echo ""
echo "Press Ctrl+C to stop the server"
echo ""

# Start the server
npm run dev
