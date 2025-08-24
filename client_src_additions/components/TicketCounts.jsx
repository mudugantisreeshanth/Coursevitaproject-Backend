import React from 'react';
import { useTicketData } from '../hooks/useTicketData.js';

export function TicketCounts({ eventId = null }) {
  const { events, loading, error } = useTicketData(eventId);

  if (loading) {
    return <div className="text-center p-4">Loading ticket data...</div>;
  }

  if (error) {
    return <div className="text-red-500 p-4">Error: {error}</div>;
  }

  if (!events || events.length === 0) {
    return <div className="text-center p-4">No events found</div>;
  }

  return (
    <div className="space-y-4">
      {events.map((event) => (
        <div key={event._id} className="border rounded-lg p-4 bg-white shadow-sm">
          <h3 className="text-lg font-semibold text-gray-900 mb-3">
            {event.name}
          </h3>
          
          {/* Overall Ticket Summary */}
          <div className="grid grid-cols-3 gap-4 mb-4">
            <div className="text-center">
              <div className="text-2xl font-bold text-blue-600">
                {event.totalTicketsSold || 0}
              </div>
              <div className="text-sm text-gray-600">Tickets Sold</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-green-600">
                {event.availableTickets || 0}
              </div>
              <div className="text-sm text-gray-600">Available</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-gray-600">
                {event.totalCapacity || 0}
              </div>
              <div className="text-sm text-gray-600">Total Capacity</div>
            </div>
          </div>

          {/* Ticket Types Breakdown */}
          <div className="space-y-2">
            <h4 className="font-medium text-gray-700">Ticket Types:</h4>
            {event.ticketTypes.map((type) => (
              <div key={type.name} className="flex justify-between items-center p-2 bg-gray-50 rounded">
                <span className="font-medium">{type.name}</span>
                <div className="flex items-center space-x-4">
                  <span className="text-sm text-gray-600">
                    ₹{type.price} {type.currency}
                  </span>
                  <span className="text-sm text-gray-600">
                    {type.sold || 0} sold
                  </span>
                  <span className="text-sm text-green-600 font-medium">
                    {type.available || 0} available
                  </span>
                </div>
              </div>
            ))}
          </div>

          {/* Google Form Link */}
          {event.googleForm && event.googleForm.formUrl && (
            <div className="mt-4 p-3 bg-blue-50 rounded-lg">
              <div className="flex items-center justify-between">
                <span className="text-sm text-blue-700">
                  📝 Ticket Booking Form Available
                </span>
                <a
                  href={event.googleForm.formUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-sm text-blue-600 hover:text-blue-800 underline"
                >
                  Open Form
                </a>
              </div>
            </div>
          )}

          {/* Last Sync Info */}
          {event.lastSyncAt && (
            <div className="mt-3 text-xs text-gray-500 text-center">
              Last updated: {new Date(event.lastSyncAt).toLocaleString()}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

// Component for single event
export function SingleEventTickets({ eventId }) {
  const { event, loading, error } = useTicketData(eventId);

  if (loading) {
    return <div className="text-center p-4">Loading event data...</div>;
  }

  if (error) {
    return <div className="text-red-500 p-4">Error: {error}</div>;
  }

  if (!event) {
    return <div className="text-center p-4">Event not found</div>;
  }

  return <TicketCounts eventId={eventId} />;
}
