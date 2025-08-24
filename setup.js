import { connectDB } from './src/db.js';
import Event from './src/models/Event.js';
import { SyncState } from './src/models/SyncState.js';

async function setup() {
  try {
    console.log('🚀 Setting up CourseVita Event Analytics Server...\n');
    
    // Connect to database
    console.log('🔌 Connecting to database...');
    await connectDB();
    console.log('✅ Database connected successfully\n');

    // Check if events exist
    const existingEvents = await Event.find({});
    if (existingEvents.length === 0) {
      console.log('📅 Creating sample events...');
      
      const devSummit = await Event.create({
        hostId: 'host_001',
        name: 'Dev Summit 2025',
        slug: 'dev-summit-2025',
        startsAt: new Date(Date.now()+86400000),
        endsAt: new Date(Date.now()+172800000),
        ticketTypes: [
          { name: 'General', price: 499, currency: 'INR', capacity: 200 },
          { name: 'VIP', price: 1499, currency: 'INR', capacity: 50 },
          { name: 'Student', price: 299, currency: 'INR', capacity: 100 }
        ]
      });
      
      // Create events that match the Google Sheet data
      const holiEvent = await Event.create({
        hostId: 'host_003',
        name: 'HOLI EVENT',
        slug: 'holi-event-2025',
        startsAt: new Date(Date.now()+86400000),
        endsAt: new Date(Date.now()+172800000),
        ticketTypes: [
          { name: 'General', price: 299, currency: 'INR', capacity: 100 },
          { name: 'VIP', price: 799, currency: 'INR', capacity: 50 }
        ]
      });
      
      const conference = await Event.create({
        hostId: 'host_004',
        name: 'CONFERENCE',
        slug: 'conference-2025',
        startsAt: new Date(Date.now()+172800000),
        endsAt: new Date(Date.now()+259200000),
        ticketTypes: [
          { name: 'General', price: 599, currency: 'INR', capacity: 150 },
          { name: 'VIP', price: 1299, currency: 'INR', capacity: 75 }
        ]
      });
      
      const concert = await Event.create({
        hostId: 'host_005',
        name: 'CONCERT',
        slug: 'concert-2025',
        startsAt: new Date(Date.now()+259200000),
        endsAt: new Date(Date.now()+345600000),
        ticketTypes: [
          { name: 'General', price: 399, currency: 'INR', capacity: 200 }
        ]
      });
      
      const functionEvent = await Event.create({
        hostId: 'host_006',
        name: 'FUNC',
        slug: 'function-2025',
        startsAt: new Date(Date.now()+345600000),
        endsAt: new Date(Date.now()+432000000),
        ticketTypes: [
          { name: 'General', price: 199, currency: 'INR', capacity: 100 }
        ]
      });
      
      const techConference = await Event.create({
        hostId: 'host_002',
        name: 'Tech Conference 2025',
        slug: 'tech-conference-2025',
        startsAt: new Date(Date.now()+172800000),
        endsAt: new Date(Date.now()+259200000),
        ticketTypes: [
          { name: 'Early Bird', price: 799, currency: 'INR', capacity: 150 },
          { name: 'Regular', price: 999, currency: 'INR', capacity: 200 },
          { name: 'Premium', price: 1999, currency: 'INR', capacity: 75 }
        ]
      });
      
      console.log(`✅ Created event: ${devSummit.name} (${devSummit.slug})`);
      console.log(`✅ Created event: ${holiEvent.name} (${holiEvent.slug})`);
      console.log(`✅ Created event: ${conference.name} (${conference.slug})`);
      console.log(`✅ Created event: ${concert.name} (${concert.slug})`);
      console.log(`✅ Created event: ${functionEvent.name} (${functionEvent.slug})`);
      console.log(`✅ Created event: ${techConference.name} (${techConference.slug})`);
    } else {
      console.log(`📅 Found ${existingEvents.length} existing events`);
      existingEvents.forEach(event => {
        console.log(`   - ${event.name} (${event.slug})`);
      });
    }

    // Check if sync states exist
    const existingSyncStates = await SyncState.find({});
    if (existingSyncStates.length === 0) {
      console.log('\n🔄 No sync states found. You can create them when you set up Google Sheets integration.');
    } else {
      console.log(`\n🔄 Found ${existingSyncStates.length} existing sync states`);
      existingSyncStates.forEach(state => {
        console.log(`   - ${state.spreadsheetId}:${state.worksheet} (Last: ${state.lastCount})`);
      });
    }

    console.log('\n🎉 Setup completed successfully!');
    console.log('\n📋 Next steps:');
    console.log('1. Create a .env file with your configuration');
    console.log('2. Set up Google Service Account for Sheets integration');
    console.log('3. Update SHEETS_SPREADSHEET_ID in .env');
    console.log('4. Start the server with: npm run dev');
    console.log('5. Test the API endpoints');
    
  } catch (error) {
    console.error('❌ Setup failed:', error.message);
    console.error('Stack trace:', error.stack);
    process.exit(1);
  } finally {
    process.exit(0);
  }
}

setup();
