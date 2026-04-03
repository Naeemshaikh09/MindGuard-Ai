const express = require('express');
const router = express.Router();
const { handleWhatsAppWebhook } = require('../controllers/whatsappController');

// Twilio sends POST to this webhook
router.post('/webhook', handleWhatsAppWebhook);

// Health check for Twilio webhook verification
router.get('/webhook', (req, res) => {
  res.send('<Response><Message>MindGuard AI WhatsApp Bot is active 🧠💙</Message></Response>');
});

module.exports = router;
