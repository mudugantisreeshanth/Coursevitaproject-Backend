import express from "express";
import Event from "../models/Event.js";
import TicketSale from "../models/TicketSale.js";
import { SyncState } from "../models/SyncState.js";
import { readWorksheet } from "../services/googleSheets.js";
import { getFormResponses as getGoogleFormResponses } from "../services/googleForms.js";
import { sendTicketEmail } from "../services/email.js";
import { emitTicketUpdate, emitNewTicketSale } from "../services/realtime.js";

const router = express.Router();

const SPREADSHEET_ID = process.env.SHEETS_SPREADSHEET_ID;
const WORKSHEET_NAME = process.env.SHEETS_WORKSHEET_NAME || "EVENTANALYTICS";
const DEFAULT_EVENT = process.env.EVENT_SLUG || "dev-summit-2025";
const SYNC_SECRET_HDR = "x-sync-secret";

// Map Google Sheet column titles → backend fields (for legacy sheets)
const FIELD_MAP = {
  "Full Name": "name",
  "Email": "email",
  "Phone": "phone",
  "EventName": "eventSlug",
  "TicketType": "ticketType",
  "Quantity": "qty",
};

// Map Google Form response columns → backend fields
const FORM_FIELD_MAP = {
  "Timestamp": "timestamp",
  "Full Name": "name",
  "Email Address": "email",
  "Phone Number": "phone",
  "Ticket Type": "ticketType",
  "Number of Tickets": "qty",
  "Event ID": "eventId"
};

// Map event names from sheet to event slugs in database
const EVENT_NAME_MAP = {
  "HOLI EVENT": "holi-event-2025",
  "CONFERENCE": "conference-2025", 
  "CONCERT": "concert-2025",
  "FUNC": "function-2025"
};

// Map ticket types from sheet to database ticket types
const TICKET_TYPE_MAP = {
  "VVIP": "VIP",
  "VIP": "VIP", 
  "GEN": "General"
};

function rowToPayload(rowObj, isFormResponse = false) {
  const mapped = {};
  const fieldMap = isFormResponse ? FORM_FIELD_MAP : FIELD_MAP;

  for (const [sheetCol, backendKey] of Object.entries(fieldMap)) {
    if (rowObj[sheetCol] !== undefined) {
      mapped[backendKey] = rowObj[sheetCol];
    }
  }

  const attendee = {
    name: mapped.name || "",
    email: mapped.email || "",
    phone: mapped.phone || "",
  };

  const qty = parseInt(mapped.qty || "1", 10) || 1;
  
  if (isFormResponse) {
    // Google Form response - use Event ID directly
    return {
      eventId: mapped.eventId,
      attendee,
      ticketType: mapped.ticketType || "",
      qty,
      timestamp: mapped.timestamp
    };
  } else {
    // Legacy sheet - map event name to slug
    const eventName = mapped.eventSlug || "";
    const eventSlug = EVENT_NAME_MAP[eventName] || DEFAULT_EVENT;
    
    // Map ticket type to database ticket type
    const sheetTicketType = mapped.ticketType || "";
    const ticketType = TICKET_TYPE_MAP[sheetTicketType] || sheetTicketType;

    return {
      eventSlug,
      attendee,
      ticketType,
      qty,
    };
  }
}

async function processSale(payload, io) {
  let event;
  
  if (payload.eventId) {
    // Google Form response - find event by ID
    event = await Event.findById(payload.eventId);
    if (!event) {
      throw new Error(`Event not found with ID: ${payload.eventId}`);
    }
  } else {
    // Legacy sheet - find event by slug
    event = await Event.findOne({ slug: payload.eventSlug });
    if (!event) {
      throw new Error(`Event not found: ${payload.eventSlug}`);
    }
  }
  
  const { attendee, ticketType, qty } = payload;
  
  console.log(`🔄 Processing sale:`, { 
    eventName: event.name, 
    attendee: attendee.email, 
    ticketType, 
    qty 
  });

  console.log(`✅ Found event: ${event.name} (${event.slug})`);

  // Validate ticket type
  const type = event.ticketTypes.find((t) => t.name === ticketType);
  if (!type) {
    console.error(`❌ Invalid ticket type "${ticketType}" for event ${event.name}`);
    console.error(`Available types:`, event.ticketTypes.map(t => t.name));
    throw new Error(`Invalid ticket type "${ticketType}" for event ${event.name}`);
  }
  
  console.log(`✅ Valid ticket type: ${ticketType} (${type.name})`);

  // Check if this attendee already has a ticket for this event
  const existingSale = await TicketSale.findOne({
    eventId: event._id,
    "attendee.email": attendee.email,
    status: { $in: ["paid", "pending"] }
  });

  if (existingSale) {
    console.log(`⚠️ Attendee ${attendee.email} already has a ticket for event ${event.name}`);
    return existingSale;
  }

  // Check capacity
  const soldCount = await TicketSale.aggregate([
    { $match: { eventId: event._id, ticketTypeName: ticketType, status: "paid" } },
    { $group: { _id: null, total: { $sum: "$qty" } } },
  ]);
  const alreadySold = soldCount.length ? soldCount[0].total : 0;
  const remaining = type.capacity - alreadySold;

  console.log(`📊 Capacity check: ${alreadySold} sold, ${remaining} remaining out of ${type.capacity}`);

  if (qty > remaining) {
    console.error(`❌ Not enough tickets left. Requested: ${qty}, Remaining: ${remaining}`);
    throw new Error(`Not enough tickets left. Remaining: ${remaining}`);
  }

  // Create TicketSale record
  console.log(`🎫 Creating ticket sale for ${attendee.email}...`);
  const sale = await TicketSale.create({
    eventId: event._id,
    ticketTypeName: ticketType,
    qty,
    attendee,
    status: "paid",
  });

  console.log(`✅ Created ticket sale: ${attendee.email} for ${ticketType} x${qty} (ID: ${sale._id})`);

  // Update event ticket count
  event.totalTicketsSold = (event.totalTicketsSold || 0) + qty;
  event.lastSyncAt = new Date();
  await event.save();

  // Send email
  try {
    await sendTicketEmail(sale, event);
    console.log(`📧 Email sent to ${attendee.email}`);
  } catch (emailErr) {
    console.warn(`⚠️ Failed to send email to ${attendee.email}:`, emailErr.message);
  }

  // Emit real-time update
  if (io) {
    // Emit ticket update
    const ticketData = {
      eventId: event._id,
      eventName: event.name,
      totalTicketsSold: event.totalTicketsSold,
      availableTickets: event.availableTickets,
      lastSyncAt: event.lastSyncAt
    };
    
    emitTicketUpdate(event._id.toString(), ticketData);
    emitNewTicketSale(event._id.toString(), sale);
  }

  return sale;
}

// POST /api/sheets/sync - Sync Google Sheets data
router.post("/sync", async (req, res) => {
  try {
    const secret = process.env.SHEETS_SYNC_SECRET || "";
    if (secret && req.headers[SYNC_SECRET_HDR] !== secret) {
      return res.status(401).json({ error: "Unauthorized sync" });
    }

    if (!SPREADSHEET_ID) {
      return res.status(400).json({ error: "SHEETS_SPREADSHEET_ID not set" });
    }

    const io = req.app.get("io");
    
    // Try to detect if this is a Google Form response or legacy sheet
    let isFormResponse = false;
    let data;
    
    try {
      // First try to get data as Google Form response
      data = await getGoogleFormResponses(SPREADSHEET_ID, WORKSHEET_NAME);
      isFormResponse = true;
      console.log(`📋 Detected Google Form response format`);
    } catch (error) {
      // Fall back to legacy sheet format
      data = await readWorksheet(SPREADSHEET_ID, WORKSHEET_NAME);
      isFormResponse = false;
      console.log(`📋 Using legacy sheet format`);
    }

    const { headers, rows } = data;

    if (!rows || rows.length === 0) {
      return res.json({
        success: true,
        message: "No data to process",
        processed: 0,
        skipped: 0,
        errors: []
      });
    }

    let state = await SyncState.findOne({ 
      spreadsheetId: SPREADSHEET_ID, 
      worksheet: WORKSHEET_NAME 
    });
    
    if (!state) {
      state = await SyncState.create({ 
        spreadsheetId: SPREADSHEET_ID, 
        worksheet: WORKSHEET_NAME, 
        lastCount: 0 
      });
    }

    const newRows = rows.slice(state.lastCount);
    let processed = 0;
    let skipped = 0;
    const errors = [];

    console.log(`🔄 Processing ${newRows.length} new rows from ${isFormResponse ? 'Google Form' : 'Google Sheet'}`);

    for (const row of newRows) {
      try {
        console.log(`\n🔄 Processing row:`, row);
        
        const payload = rowToPayload(row, isFormResponse);
        console.log(`📋 Mapped payload:`, payload);
        
        // Validate required fields
        if (!payload.attendee.email || !payload.ticketType) {
          console.log(`⚠️ Skipping row with missing data:`, row);
          console.log(`   Email: ${payload.attendee.email}, TicketType: ${payload.ticketType}`);
          skipped++;
          continue;
        }

        // Process the sale
        console.log(`🎫 Processing sale for ${payload.attendee.email}...`);
        await processSale(payload, io);
        processed++;
        console.log(`✅ Row processed successfully`);
        
      } catch (err) {
        console.error(`❌ Error processing row:`, row);
        console.error(`   Error:`, err.message);
        errors.push({
          row: row,
          error: err.message
        });
        skipped++;
      }
    }

    // Update sync state
    state.lastCount = rows.length;
    state.updatedAt = new Date();
    await state.save();

    console.log(`✅ Sync completed: ${processed} processed, ${skipped} skipped`);

    return res.json({
      success: true,
      headers,
      processed,
      skipped,
      errors,
      totalRows: rows.length,
      lastProcessed: state.lastCount,
      isFormResponse
    });
    
  } catch (err) {
    console.error("[Sheets Sync] Fatal Error:", err);
    return res.status(500).json({ error: err.message });
  }
});

router.get("/preview", async (req, res) => {
  try {
    if (!SPREADSHEET_ID) {
      return res.status(400).json({ error: "SHEETS_SPREADSHEET_ID not set" });
    }
    
    const data = await readWorksheet(SPREADSHEET_ID, WORKSHEET_NAME);
    res.json({ ...data, preview: data.rows.slice(0, 5) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/sheets/status - Check sync status
router.get("/status", async (req, res) => {
  try {
    const state = await SyncState.findOne({ 
      spreadsheetId: SPREADSHEET_ID, 
      worksheet: WORKSHEET_NAME 
    });
    
    res.json({
      success: true,
      syncState: state,
      spreadsheetId: SPREADSHEET_ID,
      worksheetName: WORKSHEET_NAME
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/sheets/test-sale - Test endpoint to create a ticket sale
router.post("/test-sale", async (req, res) => {
  try {
    const { eventSlug, attendee, ticketType, qty } = req.body;
    
    if (!eventSlug || !attendee || !ticketType || !qty) {
      return res.status(400).json({ 
        error: "Missing required fields: eventSlug, attendee, ticketType, qty" 
      });
    }

    const io = req.app.get("io");
    const sale = await processSale({ eventSlug, attendee, ticketType, qty }, io);
    
    res.json({
      success: true,
      message: "Test ticket sale created successfully",
      sale
    });
    
  } catch (err) {
    console.error("[Test Sale] Error:", err);
    res.status(500).json({ error: err.message });
  }
});

export default router;
