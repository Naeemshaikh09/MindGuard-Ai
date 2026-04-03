// Daily.co REST API integration
// Sign up free at https://www.daily.co — 10,000 min/month free, no credit card

const DAILY_API_KEY = process.env.DAILY_API_KEY || '';
const DAILY_BASE = 'https://api.daily.co/v1';

async function dailyRequest(method, path, body = null) {
  if (!DAILY_API_KEY) throw new Error('DAILY_API_KEY not configured in .env');

  const res = await fetch(`${DAILY_BASE}${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${DAILY_API_KEY}`,
    },
    body: body ? JSON.stringify(body) : undefined,
  });

  if (!res.ok) {
    const err = await res.text();
    throw new Error(`Daily.co API error: ${res.status} — ${err}`);
  }
  return res.json();
}

// Create a new Daily.co room for a session
async function createRoom(bookingId) {
  const roomName = `mg-${bookingId}-${Date.now()}`;
  const expiresAt = Math.floor(Date.now() / 1000) + 24 * 60 * 60; // 24 hours

  const room = await dailyRequest('POST', '/rooms', {
    name: roomName,
    privacy: 'private',
    properties: {
      exp: expiresAt,
      max_participants: 2,
      enable_chat: true,
      enable_screenshare: false,
      start_video_off: false,
      start_audio_off: false,
    },
  });

  return room;
}

// Generate a meeting token for a participant
async function createToken(roomName, participantName, isOwner = false) {
  const expiresAt = Math.floor(Date.now() / 1000) + 24 * 60 * 60;

  const token = await dailyRequest('POST', '/meeting-tokens', {
    properties: {
      room_name: roomName,
      user_name: participantName,
      is_owner: isOwner,
      exp: expiresAt,
    },
  });

  return token.token;
}

// Delete a room after session ends
async function deleteRoom(roomName) {
  try {
    await dailyRequest('DELETE', `/rooms/${roomName}`);
  } catch { /* non-fatal */ }
}

module.exports = { createRoom, createToken, deleteRoom };
