import express from "express";
import Event from "../models/Event.js";
import TicketSale from "../models/TicketSale.js";
import { sendTicketEmail } from "../services/email.js";

const router = express.Router();

router.post("/submit", async (req, res) => {
  try {
    const { eventSlug, attendee, ticketType, qty } = req.body;

    // 1. Find event by slug
    const event = await Event.findOne({ slug: eventSlug });
    if (!event) return res.status(404).json({ error: "Event not found" });

    // 2. Validate ticket type
    const type = event.ticketTypes.find(t => t.name === ticketType);
    if (!type) return res.status(400).json({ error: "Invalid ticket type" });

    // 3. Check capacity
    const soldCount = await TicketSale.aggregate([
      { $match: { eventId: event._id, ticketTypeName: ticketType, status: "paid" } },
      { $group: { _id: null, total: { $sum: "$qty" } } }
    ]);
    const alreadySold = soldCount.length ? soldCount[0].total : 0;

    if (alreadySold + qty > type.capacity) {
      return res.status(400).json({ error: "Not enough tickets left" });
    }

    // 4. Save ticket sale (default status = "paid" for now)
    const sale = await TicketSale.create({
      eventId: event._id,
      ticketTypeName: ticketType,
      qty,
      attendee,
      status: "paid" // 🔑 important fix
    });

    // 5. Send confirmation email with QR
    await sendTicketEmail(sale, event);

    // 6. Emit real-time update
    req.app.get("io").to(event._id.toString()).emit("metrics:update");

    res.json({ success: true, sale });
  } catch (err) {
    console.error("❌ Error in /forms/submit:", err);
    res.status(500).json({ error: "Server error" });
  }
});

export default router;
