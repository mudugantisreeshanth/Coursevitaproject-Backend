import mongoose from 'mongoose';

//
// SyncState Schema → only tracks sync progress
//
const syncStateSchema = new mongoose.Schema({
  spreadsheetId: { type: String, required: true },
  worksheet:     { type: String, required: true },
  lastCount:     { type: Number, default: 0 },  // processed rows count
  updatedAt:     { type: Date, default: Date.now }
});

syncStateSchema.index({ spreadsheetId: 1, worksheet: 1 }, { unique: true });

export const SyncState = mongoose.model('SyncState', syncStateSchema);


//
// Submission Schema → stores attendee ticket details
//
const attendeeSchema = new mongoose.Schema({
  name:  { type: String, required: true },
  email: { type: String, required: true, index: true },
  phone: { type: String }
}, { _id: false });

const submissionSchema = new mongoose.Schema({
  eventSlug: { type: String, required: true, index: true },

  attendee: {
    type: attendeeSchema,
    required: true
  },

  ticketType: { type: String, required: true },
  qty: { type: Number, default: 1, min: 1 },

  createdAt: { type: Date, default: Date.now }
});

submissionSchema.index({ eventSlug: 1, "attendee.email": 1 }, { unique: true });

export const Submission = mongoose.model('Submission', submissionSchema);
