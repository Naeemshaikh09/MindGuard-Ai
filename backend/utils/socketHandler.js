const socketIo = require('socket.io');

let io;
const activeUsers = new Map();
// Room message history (last 50 per room)
const roomHistory = new Map();

const CRISIS_WORDS = ['suicide','kill myself','want to die','self harm','hurt myself','marna chahta','aatmhatya'];

function isCrisis(text) {
  const lower = text.toLowerCase();
  return CRISIS_WORDS.some(w => lower.includes(w));
}

const initSocket = (server) => {
  io = socketIo(server, {
    cors: {
      origin: process.env.FRONTEND_URL || 'http://localhost:3000',
      methods: ['GET', 'POST'],
      credentials: true,
    },
  });

  // Redis adapter — required for multi-instance deployments (horizontal scaling)
  // Conditionally applied: only when REDIS_URL is configured.
  // Without this, Socket.io events cannot be broadcast across multiple API instances.
  if (process.env.REDIS_URL) {
    try {
      const { createAdapter } = require('@socket.io/redis-adapter');
      const { Redis } = require('ioredis');
      const pubClient = new Redis(process.env.REDIS_URL);
      const subClient = pubClient.duplicate();
      io.adapter(createAdapter(pubClient, subClient));
      // Log once on startup — not per connection
      pubClient.once('connect', () => {
        const logger = require('./logger');
        logger.info('Socket.io Redis adapter connected — multi-instance broadcasting enabled');
      });
    } catch (err) {
      const logger = require('./logger');
      logger.warn('Socket.io Redis adapter failed to initialise: ' + err.message + ' — falling back to in-memory adapter (single-instance only)');
    }
  }

  io.on('connection', (socket) => {
    // ── Global presence ──────────────────────────────────────────────────────
    socket.on('user_online', (userData) => {
      if (userData?.userId) {
        activeUsers.set(socket.id, { userId: userData.userId, name: userData.name, onlineAt: new Date() });
        // Join personal room for targeted notifications
        socket.join(`user_${userData.userId}`);
        io.emit('active_users_count', activeUsers.size);
        io.emit('user_status_change', { userId: userData.userId, status: 'online' });
      }
    });

    socket.on('typing', (data) => {
      socket.broadcast.emit('user_typing', data);
    });

    // ── Peer Support Rooms ────────────────────────────────────────────────────
    socket.on('join_room', ({ room, userId, name, avatar }) => {
      socket.join(room);
      socket.data.room = room;
      socket.data.userId = userId;
      socket.data.name = name || 'Anonymous';
      socket.data.avatar = avatar || '🦋';

      // Send history
      const history = roomHistory.get(room) || [];
      socket.emit('room_history', history);

      // Broadcast user count
      const count = io.sockets.adapter.rooms.get(room)?.size || 0;
      io.to(room).emit('room_users', count);

      // Welcome message
      const welcomeMsg = {
        id: `sys_${Date.now()}`,
        user: 'system',
        name: 'MindGuard',
        avatar: '🧠',
        text: `${name || 'Someone'} joined the room. Welcome! 💙`,
        time: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
      };
      io.to(room).emit('room_message', welcomeMsg);
    });

    socket.on('room_message', ({ room, text, userId, name, avatar }) => {
      if (!text?.trim() || !room) return;

      // Crisis detection — send private alert
      if (isCrisis(text)) {
        socket.emit('room_message', {
          id: `crisis_${Date.now()}`,
          user: 'system',
          name: 'MindGuard AI',
          avatar: '🧠',
          text: '💙 I noticed something in your message. If you\'re struggling, please reach out: iCall: 9152987821 | Vandrevala: 1860-2662-345 | Emergency: 112',
          time: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
        });
      }

      const msg = {
        id: `${socket.id}_${Date.now()}`,
        user: userId,
        name: name || 'Anonymous',
        avatar: avatar || '🦋',
        text: text.trim().slice(0, 500), // max 500 chars
        time: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
      };

      // Store in history (last 50)
      if (!roomHistory.has(room)) roomHistory.set(room, []);
      const history = roomHistory.get(room);
      history.push(msg);
      if (history.length > 50) history.shift();

      io.to(room).emit('room_message', msg);
    });

    socket.on('leave_room', ({ room }) => {
      socket.leave(room);
      const count = io.sockets.adapter.rooms.get(room)?.size || 0;
      io.to(room).emit('room_users', count);
    });

    // ── Booking Direct Messages (real-time) ──────────────────────────────────
    socket.on('join_booking_room', ({ room, userId }) => {
      socket.join(room);
      socket.data.bookingRoom = room;
    });

    socket.on('leave_booking_room', ({ room }) => {
      socket.leave(room);
    });

    // ── Disconnect ────────────────────────────────────────────────────────────
    socket.on('disconnect', () => {
      const userData = activeUsers.get(socket.id);
      if (userData) {
        io.emit('user_status_change', { userId: userData.userId, status: 'offline' });
        activeUsers.delete(socket.id);
        io.emit('active_users_count', activeUsers.size);
      }
      // Update room count if was in a room
      if (socket.data.room) {
        const count = io.sockets.adapter.rooms.get(socket.data.room)?.size || 0;
        io.to(socket.data.room).emit('room_users', count);
      }
    });
  });

  return io;
};

const getIo = () => {
  if (!io) throw new Error('Socket.io not initialized!');
  return io;
};

const getActiveUsersCount = () => activeUsers.size;

// Push a real-time notification to a specific user
const pushNotificationToUser = (userId, notification) => {
  if (!io) return; // Socket not initialized yet — notification will be fetched via polling
  try {
    io.to(`user_${userId}`).emit('new_notification', notification);
  } catch { /* non-blocking */ }
};

module.exports = { initSocket, getIo, getActiveUsersCount, pushNotificationToUser };
