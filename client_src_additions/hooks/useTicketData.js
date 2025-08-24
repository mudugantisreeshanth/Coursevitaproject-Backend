import { useState, useEffect } from 'react';
import { io } from 'socket.io-client';

const API_BASE = 'http://localhost:4000/api';

export function useTicketData(eventId = null) {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [socket, setSocket] = useState(null);

  // Fetch events data
  const fetchEvents = async () => {
    try {
      setLoading(true);
      const response = await fetch(`${API_BASE}/events`);
      const data = await response.json();
      
      if (data.success) {
        setEvents(data.events);
      } else {
        setError(data.error || 'Failed to fetch events');
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  // Fetch specific event data
  const fetchEvent = async (id) => {
    try {
      setLoading(true);
      const response = await fetch(`${API_BASE}/events/${id}`);
      const data = await response.json();
      
      if (data.success) {
        setEvents([data.event]);
      } else {
        setError(data.error || 'Failed to fetch event');
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  // Fetch event tickets
  const fetchEventTickets = async (id) => {
    try {
      const response = await fetch(`${API_BASE}/events/${id}/tickets`);
      const data = await response.json();
      
      if (data.success) {
        return data;
      } else {
        throw new Error(data.error || 'Failed to fetch tickets');
      }
    } catch (err) {
      setError(err.message);
      return null;
    }
  };

  // Setup real-time updates
  useEffect(() => {
    const newSocket = io('http://localhost:4000');
    setSocket(newSocket);

    // Join admin room for all events
    newSocket.emit('join:admin');

    // Listen for ticket updates
    newSocket.on('tickets:update', (data) => {
      setEvents(prevEvents => 
        prevEvents.map(event => 
          event._id === data.eventId 
            ? { ...event, totalTicketsSold: data.totalTicketsSold, availableTickets: data.availableTickets }
            : event
        )
      );
    });

    // Listen for new ticket sales
    newSocket.on('ticket:sold', (data) => {
      console.log('New ticket sold:', data);
      // You can add additional logic here for real-time updates
    });

    // Listen for event updates
    newSocket.on('event:updated', (data) => {
      setEvents(prevEvents => 
        prevEvents.map(event => 
          event._id === data.eventId ? data.event : event
        )
      );
    });

    return () => {
      newSocket.close();
    };
  }, []);

  // Initial data fetch
  useEffect(() => {
    if (eventId) {
      fetchEvent(eventId);
    } else {
      fetchEvents();
    }
  }, [eventId]);

  return {
    events,
    loading,
    error,
    fetchEvents,
    fetchEvent,
    fetchEventTickets,
    refetch: () => eventId ? fetchEvent(eventId) : fetchEvents()
  };
}

// Hook for single event
export function useEvent(eventId) {
  const [event, setEvent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [socket, setSocket] = useState(null);

  useEffect(() => {
    if (!eventId) return;

    const fetchEvent = async () => {
      try {
        setLoading(true);
        const response = await fetch(`http://localhost:4000/api/events/${eventId}`);
        const data = await response.json();
        
        if (data.success) {
          setEvent(data.event);
        } else {
          setError(data.error || 'Failed to fetch event');
        }
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchEvent();
  }, [eventId]);

  // Setup real-time updates for specific event
  useEffect(() => {
    if (!eventId) return;

    const newSocket = io('http://localhost:4000');
    setSocket(newSocket);

    // Join event room
    newSocket.emit('join:event', eventId);

    // Listen for ticket updates
    newSocket.on('tickets:update', (data) => {
      if (data.eventId === eventId) {
        setEvent(prev => prev ? { ...prev, ...data } : prev);
      }
    });

    // Listen for new ticket sales
    newSocket.on('ticket:sold', (data) => {
      if (data.eventId === eventId) {
        console.log('New ticket sold for this event:', data);
        // Refresh event data
        fetchEvent();
      }
    });

    return () => {
      newSocket.close();
    };
  }, [eventId]);

  return { event, loading, error };
}
