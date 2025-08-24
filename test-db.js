import { connectDB } from './src/db.js';
import Event from './src/models/Event.js';
import TicketSale from './src/models/TicketSale.js';
import { SyncState } from './src/models/SyncState.js';

async function testDatabase() {
  try {
    console.log('🔌 Testing database connection...');
    await connectDB();
    console.log('✅ Database connected successfully');

    // Test Event model
    console.log('\n📅 Testing Event model...');
    const events = await Event.find({});
    console.log(`Found ${events.length} events in database`);
    
    if (events.length > 0) {
      events.forEach(event => {
        console.log(`- ${event.name} (${event.slug}) with ${event.ticketTypes.length} ticket types`);
      });
    } else {
      console.log('⚠️ No events found. Run npm run seed to create sample data.');
    }

    // Test TicketSale model
    console.log('\n🎫 Testing TicketSale model...');
    const sales = await TicketSale.find({});
    console.log(`Found ${sales.length} ticket sales in database`);
    
    if (sales.length > 0) {
      sales.forEach(sale => {
        console.log(`- ${sale.attendee.email} bought ${sale.qty}x ${sale.ticketTypeName}`);
      });
    } else {
      console.log('ℹ️ No ticket sales found yet. This is normal for a new setup.');
    }

    // Test SyncState model
    console.log('\n🔄 Testing SyncState model...');
    const syncStates = await SyncState.find({});
    console.log(`Found ${syncStates.length} sync states in database`);
    
    if (syncStates.length > 0) {
      syncStates.forEach(state => {
        console.log(`- ${state.spreadsheetId}:${state.worksheet} - Last count: ${state.lastCount}`);
      });
    } else {
      console.log('ℹ️ No sync states found yet. This is normal for a new setup.');
    }

    // Test creating a sample event if none exists
    if (events.length === 0) {
      console.log('\n🌱 Creating sample event...');
      const sampleEvent = await Event.create({
        hostId: 'test_host',
        name: 'Test Event 2025',
        slug: 'test-event-2025',
        startsAt: new Date(Date.now() + 86400000),
        endsAt: new Date(Date.now() + 172800000),
        ticketTypes: [
          { name: 'General', price: 100, currency: 'INR', capacity: 50 },
          { name: 'VIP', price: 250, currency: 'INR', capacity: 20 }
        ]
      });
      console.log(`✅ Created sample event: ${sampleEvent.name} (${sampleEvent.slug})`);
    }

    console.log('\n🎉 Database test completed successfully!');
    
  } catch (error) {
    console.error('❌ Database test failed:', error.message);
    console.error('Stack trace:', error.stack);
  } finally {
    process.exit(0);
  }
}

testDatabase();
