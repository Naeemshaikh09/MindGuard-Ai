const socketIo = require('socket.io');
const jwt = require('jsonwebtoken');

let io;
const activeUsers = new Map();
// Room message history (last 50 per room) — keyed by room name
const roomHistory = new Map();
// Per-socket message rate limiting — max 10 messages per 5 seconds
const msgRateLimits = new Map();
const MSG_RATE_MAX = 10;
const MSG_RATE_WINDOW_MS = 5000;

const CRISIS_WORDS = ['suicide','kill myself','want to die','self harm','hurt myself','marna chahta','aatmhatya'];

function isCrisis(text) {
  const lower = text.toLowerCase();
  return CRISIS_WORDS.some(w => lower.includes(w));
}

// Escape HTML to prevent XSS in room messages
function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#x27;');
}

// Validate JWT from socket handshake — returns decoded payload or null
function validateSocketToken(token) {
  if (!token) return null;
  try {
    return jwt.verify(token, process.env.JWT_SECRET, { algorithms: ['HS256'] });
  } catch {
    return null;
  }
}

// Per-socket message rate limiter — returns true if allowed
function checkMsgRate(socketId) {
  const now = Date.now();
  const d = msgRateLimits.get(socketId) || { count: 0, windowStart: now };
  if (now - d.windowStart > MSG_RATE_WINDOW_MS) { d.count = 1; d.windowStart = now; }
  else d.count++;
  msgRateLimits.set(socketId, d);
  return d.count <= MSG_RATE_MAX;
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
  if (process.env.REDIS_URL) {
    try {
      const { createAdapter } = require('@socket.io/redis-adapter');
      const { Redis } = require('ioredis');
      const pubClient = new Redis(process.env.REDIS_URL);
      const subClient = pubClient.duplicate();
      
      // Add error handlers to prevent warnings
      pubClient.on('error', (err) => {
        const logger = require('./logger');
        logger.error('Socket.io Redis pub client error:', err.message);
      });
      
      subClient.on('error', (err) => {
        const logger = require('./logger');
        logger.error('Socket.io Redis sub client error:', err.message);
      });
      
      io.adapter(createAdapter(pubClient, subClient));
      pubClient.once('connect', () => {
        const logger = require('./logger');
        logger.info('Socket.io Redis adapter connected — multi-instance broadcasting enabled');
      });
    } catch (err) {
      const logger = require('./logger');
      logger.warn('Socket.io Redis adapter failed: ' + err.message + ' — falling back to in-memory adapter');
    }
  }

  // ── Connection-level JWT authentication ──────────────────────────────────
  // Token passed as handshake auth: socket = io(url, { auth: { token } })
  // or as query param: io(url, { query: { token } }) for EventSource compatibility
  io.use((socket, next) => {
    const token = socket.handshake.auth?.token || socket.handshake.query?.token;
    const decoded = validateSocketToken(token);
    if (!decoded) {
      // Allow unauthenticated connections for public peer-support rooms
      // but mark socket as anonymous — room join will be restricted
      socket.data.userId = null;
      socket.data.authenticated = false;
      return next();
    }
    socket.data.userId = decoded.id;
    socket.data.tokenVersion = decoded.tokenVersion;
    socket.data.authenticated = true;
    next();
  });

  io.on('connection', (socket) => {
    // ── Global presence ──────────────────────────────────────────────────────
    socket.on('user_online', (userData) => {
      // Only trust userId from verified JWT, not from client payload
      const userId = socket.data.authenticated ? socket.data.userId : null;
      if (userId) {
        activeUsers.set(socket.id, { userId, name: userData?.name, onlineAt: new Date() });
        socket.join(`user_${userId}`);
        io.emit('active_users_count', activeUsers.size);
        io.emit('user_status_change', { userId, status: 'online' });
      }
    });

    socket.on('typing', (data) => {
      if (!socket.data.authenticated) return; // unauthenticated users can't trigger typing
      socket.broadcast.emit('user_typing', data);
    });

    // ── Peer Support Rooms ────────────────────────────────────────────────────
    socket.on('join_room', ({ room, name, avatar }) => {
      if (!room || typeof room !== 'string') return;

      // Prevent joining personal notification rooms (user_<id>) via join_room
      // Those are reserved for server-push notifications only
      if (room.startsWith('user_') || room.startsWith('booking_')) {
        socket.emit('error', { message: 'Cannot join reserved room' });
        return;
      }

      // Sanitise room name — alphanumeric + hyphens only
      const safeRoom = room.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64);
      if (!safeRoom) return;

      socket.join(safeRoom);
      socket.data.room = safeRoom;
      // Use authenticated userId if available, otherwise anonymous
      socket.data.userId = socket.data.userId || `anon_${socket.id.slice(0, 8)}`;
      socket.data.name = escapeHtml((name || 'Anonymous').slice(0, 30));
      socket.data.avatar = escapeHtml((avatar || '🦋').slice(0, 4));

      const history = roomHistory.get(safeRoom) || [];
      socket.emit('room_history', history);

      const count = io.sockets.adapter.rooms.get(safeRoom)?.size || 0;
      io.to(safeRoom).emit('room_users', count);

      io.to(safeRoom).emit('room_message', {
        id: `sys_${Date.now()}`,
        user: 'system',
        name: 'MindGuard',
        avatar: '🧠',
        text: `${socket.data.name} joined the room. Welcome! 💙`,
        time: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
      });
    });

    socket.on('room_message', ({ room, text }) => {
      if (!text?.trim() || !room) return;

      // Rate limiting — prevent message flooding
      if (!checkMsgRate(socket.id)) {
        socket.emit('error', { message: 'Sending too fast. Please slow down.' });
        return;
      }

      const safeRoom = room.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64);
      if (!safeRoom || !socket.rooms.has(safeRoom)) return; // must be in the room

      // Escape user content before broadcasting
      const safeText = escapeHtml(text.trim()).slice(0, 500);

      if (isCrisis(safeText)) {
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
        user: socket.data.userId,
        name: socket.data.name || 'Anonymous',
        avatar: socket.data.avatar || '🦋',
        text: safeText,
        time: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
      };

      if (!roomHistory.has(safeRoom)) roomHistory.set(safeRoom, []);
      const history = roomHistory.get(safeRoom);
      history.push(msg);
      if (history.length > 50) history.shift();

      io.to(safeRoom).emit('room_message', msg);
    });

    socket.on('leave_room', ({ room }) => {
      const safeRoom = room?.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64);
      if (!safeRoom) return;
      socket.leave(safeRoom);
      const count = io.sockets.adapter.rooms.get(safeRoom)?.size || 0;
      io.to(safeRoom).emit('room_users', count);
    });

    // ── Booking Direct Messages — authenticated only ──────────────────────────
    socket.on('join_booking_room', ({ room }) => {
      if (!socket.data.authenticated) {
        socket.emit('error', { message: 'Authentication required to join booking rooms' });
        return;
      }
      if (!room || typeof room !== 'string') return;
      // Booking rooms are prefixed booking_<bookingId> — validate format
      if (!/^booking_[a-fA-F0-9]{24}$/.test(room)) {
        socket.emit('error', { message: 'Invalid booking room format' });
        return;
      }
      socket.join(room);
      socket.data.bookingRoom = room;
    });

    socket.on('leave_booking_room', ({ room }) => {
      if (room) socket.leave(room);
    });

    // ── Disconnect ────────────────────────────────────────────────────────────
    socket.on('disconnect', () => {
      const userData = activeUsers.get(socket.id);
      if (userData) {
        io.emit('user_status_change', { userId: userData.userId, status: 'offline' });
        activeUsers.delete(socket.id);
        io.emit('active_users_count', activeUsers.size);
      }
      if (socket.data.room) {
        const count = io.sockets.adapter.rooms.get(socket.data.room)?.size || 0;
        io.to(socket.data.room).emit('room_users', count);
      }
      msgRateLimits.delete(socket.id);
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
