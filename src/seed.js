import { connectDB } from './db.js';
import Event from './models/Event.js';

async function main() {
  await connectDB();
  const ev = await Event.create({
    hostId: 'host_001',
    name: 'Dev Summit 2025',
    slug: 'dev-summit-2025',
    startsAt: new Date(Date.now()+86400000),
    endsAt: new Date(Date.now()+172800000),
    ticketTypes: [
      { name: 'General', price: 499, currency: 'INR', capacity: 200 },
      { name: 'VIP', price: 1499, currency: 'INR', capacity: 50 }
    ]
  });
  console.log('Seeded event:', ev._id.toString(), ev.slug);
  process.exit(0);
}
main().catch(e => { console.error(e); process.exit(1); });
