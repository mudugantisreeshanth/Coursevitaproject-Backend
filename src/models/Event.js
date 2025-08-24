import mongoose from "mongoose";

const ticketTypeSchema = new mongoose.Schema({
  name: String,
  price: Number,
  currency: { type: String, default: "INR" },
  capacity: Number
});

const eventSchema = new mongoose.Schema({
  hostId: { type: String, required: true },
  name: { type: String, required: true },
  slug: { type: String, unique: true, required: true }, // ex: dev-summit-2025
  startsAt: { type: Date, required: true },
  endsAt: { type: Date, required: true },
  ticketTypes: [ticketTypeSchema],
  
  // Google Forms & Sheets Integration
  googleForm: {
    formId: String,
    formUrl: String,
    spreadsheetId: String,
    worksheetName: { type: String, default: 'Form Responses' }
  },
  
  // Ticket Sales Tracking
  totalTicketsSold: { type: Number, default: 0 },
  lastSyncAt: Date,
  
  createdAt: { type: Date, default: Date.now }
});

// Virtual for available tickets
eventSchema.virtual('availableTickets').get(function() {
  const totalCapacity = this.ticketTypes.reduce((sum, type) => sum + type.capacity, 0);
  return totalCapacity - this.totalTicketsSold;
});

// Virtual for sold tickets by type
eventSchema.virtual('ticketsSoldByType').get(function() {
  // This will be populated by aggregation
  return {};
});

export default mongoose.model("Event", eventSchema);
