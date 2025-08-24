import express from "express";
import Event from "../models/Event.js";
import TicketSale from "../models/TicketSale.js";
import { createTicketForm } from "../services/googleForms.js";

const router = express.Router();

// GET /api/events - Returns list of events with available ticket counts
router.get("/", async (req, res) => {
  try {
    const events = await Event.find({});
    
    // Get ticket counts for each event
    const eventsWithTickets = await Promise.all(
      events.map(async (event) => {
        const ticketCounts = await TicketSale.aggregate([
          { $match: { eventId: event._id, status: "paid" } },
          { $group: { _id: "$ticketTypeName", total: { $sum: "$qty" } } }
        ]);

        const ticketsSoldByType = {};
        let totalSold = 0;
        
        ticketCounts.forEach(count => {
          ticketsSoldByType[count._id] = count.total;
          totalSold += count.total;
        });

        // Calculate available tickets by type
        const availableByType = {};
        event.ticketTypes.forEach(type => {
          const sold = ticketsSoldByType[type.name] || 0;
          availableByType[type.name] = type.capacity - sold;
        });

        return {
          _id: event._id,
          name: event.name,
          slug: event.slug,
          startsAt: event.startsAt,
          endsAt: event.endsAt,
          ticketTypes: event.ticketTypes.map(type => ({
            ...type.toObject(),
            sold: ticketsSoldByType[type.name] || 0,
            available: type.capacity - (ticketsSoldByType[type.name] || 0)
          })),
          totalTicketsSold: totalSold,
          totalCapacity: event.ticketTypes.reduce((sum, type) => sum + type.capacity, 0),
          availableTickets: event.ticketTypes.reduce((sum, type) => sum + type.capacity, 0) - totalSold,
          googleForm: event.googleForm,
          lastSyncAt: event.lastSyncAt,
          createdAt: event.createdAt
        };
      })
    );

    res.json({
      success: true,
      events: eventsWithTickets,
      total: eventsWithTickets.length
    });

  } catch (error) {
    console.error("❌ Error fetching events:", error);
    res.status(500).json({ error: "Failed to fetch events" });
  }
});

// GET /api/events/:id - Returns specific event with detailed ticket info
router.get("/:id", async (req, res) => {
  try {
    const event = await Event.findById(req.params.id);
    if (!event) {
      return res.status(404).json({ error: "Event not found" });
    }

    // Get detailed ticket sales
    const ticketSales = await TicketSale.aggregate([
      { $match: { eventId: event._id, status: "paid" } },
      { $group: { _id: "$ticketTypeName", total: { $sum: "$qty" } } }
    ]);

    const ticketsSoldByType = {};
    let totalSold = 0;
    
    ticketSales.forEach(sale => {
      ticketsSoldByType[sale._id] = sale.total;
      totalSold += sale.total;
    });

    // Calculate available tickets by type
    const availableByType = {};
    event.ticketTypes.forEach(type => {
      const sold = ticketsSoldByType[type.name] || 0;
      availableByType[type.name] = type.capacity - sold;
    });

    const eventWithTickets = {
      ...event.toObject(),
      ticketTypes: event.ticketTypes.map(type => ({
        ...type.toObject(),
        sold: ticketsSoldByType[type.name] || 0,
        available: type.capacity - (ticketsSoldByType[type.name] || 0)
      })),
      totalTicketsSold: totalSold,
      totalCapacity: event.ticketTypes.reduce((sum, type) => sum + type.capacity, 0),
      availableTickets: event.ticketTypes.reduce((sum, type) => sum + type.capacity, 0) - totalSold,
      ticketsSoldByType,
      availableByType
    };

    res.json({
      success: true,
      event: eventWithTickets
    });

  } catch (error) {
    console.error("❌ Error fetching event:", error);
    res.status(500).json({ error: "Failed to fetch event" });
  }
});

// GET /api/events/:id/tickets - Returns total tickets sold for that event
router.get("/:id/tickets", async (req, res) => {
  try {
    const event = await Event.findById(req.params.id);
    if (!event) {
      return res.status(404).json({ error: "Event not found" });
    }

    // Get ticket sales by type
    const ticketSales = await TicketSale.aggregate([
      { $match: { eventId: event._id, status: "paid" } },
      { $group: { _id: "$ticketTypeName", total: { $sum: "$qty" } } }
    ]);

    const ticketsSoldByType = {};
    let totalSold = 0;
    
    ticketSales.forEach(sale => {
      ticketsSoldByType[sale._id] = sale.total;
      totalSold += sale.total;
    });

    // Calculate available tickets by type
    const availableByType = {};
    event.ticketTypes.forEach(type => {
      const sold = ticketsSoldByType[type.name] || 0;
      availableByType[type.name] = type.capacity - sold;
    });

    res.json({
      success: true,
      eventId: event._id,
      eventName: event.name,
      totalTicketsSold: totalSold,
      totalCapacity: event.ticketTypes.reduce((sum, type) => sum + type.capacity, 0),
      availableTickets: event.ticketTypes.reduce((sum, type) => sum + type.capacity, 0) - totalSold,
      ticketsSoldByType,
      availableByType,
      ticketTypes: event.ticketTypes.map(type => ({
        name: type.name,
        price: type.price,
        currency: type.currency,
        capacity: type.capacity,
        sold: ticketsSoldByType[type.name] || 0,
        available: type.capacity - (ticketsSoldByType[type.name] || 0)
      }))
    });

  } catch (error) {
    console.error("❌ Error fetching event tickets:", error);
    res.status(500).json({ error: "Failed to fetch event tickets" });
  }
});

// POST /api/events - Create new event with automatic Google Form
router.post("/", async (req, res) => {
  try {
    const { hostId, name, slug, startsAt, endsAt, ticketTypes } = req.body;

    // Validate required fields
    if (!hostId || !name || !slug || !startsAt || !endsAt || !ticketTypes) {
      return res.status(400).json({ 
        error: "Missing required fields: hostId, name, slug, startsAt, endsAt, ticketTypes" 
      });
    }

    // Check if slug already exists
    const existingEvent = await Event.findOne({ slug });
    if (existingEvent) {
      return res.status(400).json({ error: "Event slug already exists" });
    }

    // Create event
    const event = await Event.create({
      hostId,
      name,
      slug,
      startsAt: new Date(startsAt),
      endsAt: new Date(endsAt),
      ticketTypes
    });

    // Create Google Form for ticket booking
    try {
      const formData = await createTicketForm(event);
      
      // Update event with form data
      event.googleForm = {
        formId: formData.formId,
        formUrl: formData.formUrl,
        spreadsheetId: formData.spreadsheetId,
        worksheetName: formData.worksheetName
      };
      
      await event.save();
      
      console.log(`✅ Created event with Google Form: ${event.name}`);
      
      res.status(201).json({
        success: true,
        message: "Event created successfully with Google Form",
        event: {
          ...event.toObject(),
          googleForm: event.googleForm
        }
      });

    } catch (formError) {
      console.error("⚠️ Failed to create Google Form:", formError);
      
      // Event created but form failed - return partial success
      res.status(201).json({
        success: true,
        message: "Event created but Google Form creation failed",
        event: event.toObject(),
        warning: "Google Form creation failed. You can create it manually later."
      });
    }

  } catch (error) {
    console.error("❌ Error creating event:", error);
    res.status(500).json({ error: "Failed to create event" });
  }
});

// PUT /api/events/:id - Update event
router.put("/:id", async (req, res) => {
  try {
    const event = await Event.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    );

    if (!event) {
      return res.status(404).json({ error: "Event not found" });
    }

    res.json({
      success: true,
      message: "Event updated successfully",
      event
    });

  } catch (error) {
    console.error("❌ Error updating event:", error);
    res.status(500).json({ error: "Failed to update event" });
  }
});

// DELETE /api/events/:id - Delete event
router.delete("/:id", async (req, res) => {
  try {
    const event = await Event.findByIdAndDelete(req.params.id);
    
    if (!event) {
      return res.status(404).json({ error: "Event not found" });
    }

    // Also delete associated ticket sales
    await TicketSale.deleteMany({ eventId: req.params.id });

    res.json({
      success: true,
      message: "Event and associated ticket sales deleted successfully"
    });

  } catch (error) {
    console.error("❌ Error deleting event:", error);
    res.status(500).json({ error: "Failed to delete event" });
  }
});

// POST /api/events/:id/create-form - Manually create Google Form for existing event
router.post("/:id/create-form", async (req, res) => {
  try {
    const event = await Event.findById(req.params.id);
    if (!event) {
      return res.status(404).json({ error: "Event not found" });
    }

    if (event.googleForm && event.googleForm.formId) {
      return res.status(400).json({ error: "Event already has a Google Form" });
    }

    // Create Google Form
    const formData = await createTicketForm(event);
    
    // Update event with form data
    event.googleForm = {
      formId: formData.formId,
      formUrl: formData.formUrl,
      spreadsheetId: formData.spreadsheetId,
      worksheetName: formData.worksheetName
    };
    
    await event.save();

    res.json({
      success: true,
      message: "Google Form created successfully",
      event: {
        ...event.toObject(),
        googleForm: event.googleForm
      }
    });

  } catch (error) {
    console.error("❌ Error creating Google Form:", error);
    res.status(500).json({ error: "Failed to create Google Form" });
  }
});

export default router;
