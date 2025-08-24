import mongoose from "mongoose";

const ticketSaleSchema = new mongoose.Schema(
  {
    eventId: { type: mongoose.Schema.Types.ObjectId, ref: "Event", required: true },
    attendee: {
      name: { type: String, required: true, trim: true },
      email: { type: String, required: true, lowercase: true, trim: true },
      phone: { type: String, trim: true },
    },
    ticketTypeName: { type: String, required: true },
    qty: { type: Number, required: true, min: 1 },
    status: { 
      type: String, 
      enum: ["pending", "paid", "cancelled"], 
      default: "paid" 
    }
  },
  { timestamps: true }
)

// Optional: Indexes for faster queries
ticketSaleSchema.index({ eventId: 1 });
ticketSaleSchema.index({ "attendee.email": 1 });

const TicketSale = mongoose.model("TicketSale", ticketSaleSchema);

export default TicketSale;
