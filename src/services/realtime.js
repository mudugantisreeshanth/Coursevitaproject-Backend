import { Server } from 'socket.io';

let io;

export function initRealtime(server, clientOrigin) {
  io = new Server(server, {
    cors: {
      origin: clientOrigin,
      methods: ["GET", "POST"]
    }
  });

  io.on('connection', (socket) => {
    console.log(`🔌 Client connected: ${socket.id}`);

    // Join event room
    socket.on('join:event', (eventId) => {
      socket.join(eventId);
      console.log(`📅 Client ${socket.id} joined event room: ${eventId}`);
    });

    // Leave event room
    socket.on('leave:event', (eventId) => {
      socket.leave(eventId);
      console.log(`📅 Client ${socket.id} left event room: ${eventId}`);
    });

    // Join admin room for all events
    socket.on('join:admin', () => {
      socket.join('admin');
      console.log(`👑 Client ${socket.id} joined admin room`);
    });

    socket.on('disconnect', () => {
      console.log(`🔌 Client disconnected: ${socket.id}`);
    });
  });

  console.log('🔌 Socket.io ready');
}

export function getIO() {
  if (!io) {
    throw new Error('Socket.io not initialized. Call initRealtime first.');
  }
  return io;
}

// Emit ticket count update for specific event
export function emitTicketUpdate(eventId, ticketData) {
  if (io) {
    io.to(eventId).emit('tickets:update', ticketData);
    io.to('admin').emit('tickets:update', { eventId, ...ticketData });
    console.log(`📡 Emitted ticket update for event ${eventId}`);
  }
}

// Emit event metrics update
export function emitMetricsUpdate(eventId, metrics) {
  if (io) {
    io.to(eventId).emit('metrics:update', metrics);
    io.to('admin').emit('metrics:update', { eventId, ...metrics });
    console.log(`📡 Emitted metrics update for event ${eventId}`);
  }
}

// Emit new ticket sale
export function emitNewTicketSale(eventId, ticketSale) {
  if (io) {
    io.to(eventId).emit('ticket:sold', ticketSale);
    io.to('admin').emit('ticket:sold', { eventId, ...ticketSale });
    console.log(`📡 Emitted new ticket sale for event ${eventId}`);
  }
}

// Emit event created/updated
export function emitEventUpdate(eventId, eventData, action = 'updated') {
  if (io) {
    io.to('admin').emit(`event:${action}`, { eventId, event: eventData });
    console.log(`📡 Emitted event ${action} for event ${eventId}`);
  }
}
