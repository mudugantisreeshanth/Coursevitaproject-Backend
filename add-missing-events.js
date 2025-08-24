import { connectDB } from './src/db.js';
import Event from './src/models/Event.js';

async function addMissingEvents() {
  try {
    console.log('🚀 Adding missing events for Google Sheet data...\n');
    
    await connectDB();
    console.log('✅ Database connected successfully\n');

    // Check what events already exist
    const existingEvents = await Event.find({});
    const existingSlugs = existingEvents.map(e => e.slug);
    
    console.log('📅 Existing events:', existingSlugs);
    
    // Events needed based on Google Sheet data
    const neededEvents = [
      {
        hostId: 'host_003',
        name: 'HOLI EVENT',
        slug: 'holi-event-2025',
        startsAt: new Date(Date.now()+86400000),
        endsAt: new Date(Date.now()+172800000),
        ticketTypes: [
          { name: 'General', price: 299, currency: 'INR', capacity: 100 },
          { name: 'VIP', price: 799, currency: 'INR', capacity: 50 }
        ]
      },
      {
        hostId: 'host_004',
        name: 'CONFERENCE',
        slug: 'conference-2025',
        startsAt: new Date(Date.now()+172800000),
        endsAt: new Date(Date.now()+259200000),
        ticketTypes: [
          { name: 'General', price: 599, currency: 'INR', capacity: 150 },
          { name: 'VIP', price: 1299, currency: 'INR', capacity: 75 }
        ]
      },
      {
        hostId: 'host_005',
        name: 'CONCERT',
        slug: 'concert-2025',
        startsAt: new Date(Date.now()+259200000),
        endsAt: new Date(Date.now()+345600000),
        ticketTypes: [
          { name: 'General', price: 399, currency: 'INR', capacity: 200 }
        ]
      },
      {
        hostId: 'host_006',
        name: 'FUNC',
        slug: 'function-2025',
        startsAt: new Date(Date.now()+345600000),
        endsAt: new Date(Date.now()+432000000),
        ticketTypes: [
          { name: 'General', price: 199, currency: 'INR', capacity: 100 }
        ]
      }
    ];
    
    let created = 0;
    for (const eventData of neededEvents) {
      if (!existingSlugs.includes(eventData.slug)) {
        console.log(`📅 Creating event: ${eventData.name} (${eventData.slug})`);
        const event = await Event.create(eventData);
        console.log(`✅ Created: ${event.name} with ID: ${event._id}`);
        created++;
      } else {
        console.log(`ℹ️ Event already exists: ${eventData.name} (${eventData.slug})`);
      }
    }
    
    if (created > 0) {
      console.log(`\n🎉 Successfully created ${created} new events!`);
    } else {
      console.log(`\nℹ️ All needed events already exist.`);
    }
    
    // Show final event list
    const finalEvents = await Event.find({});
    console.log('\n📋 Final event list:');
    finalEvents.forEach(event => {
      console.log(`   - ${event.name} (${event.slug}) - ${event.ticketTypes.length} ticket types`);
    });
    
  } catch (error) {
    console.error('❌ Failed to add events:', error.message);
    console.error('Stack trace:', error.stack);
  } finally {
    process.exit(0);
  }
}

addMissingEvents();
