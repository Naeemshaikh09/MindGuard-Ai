const express = require('express');
const router = express.Router();
const { handleWhatsAppWebhook } = require('../controllers/whatsappController');

// Twilio sends POST to this webhook — with signature verification
router.post('/webhook', (req, res, next) => {
  // Verify Twilio signature if auth token is configured
  const twilioAuthToken = process.env.TWILIO_AUTH_TOKEN;
  if (twilioAuthToken && !twilioAuthToken.includes('YOUR')) {
    try {
      const twilio = require('twilio');
      const webhookUrl = `${process.env.FRONTEND_URL?.replace(':3000', ':5000') || 'http://localhost:5000'}/api/whatsapp/webhook`;
      const signature = req.headers['x-twilio-signature'] || '';
      const isValid = twilio.validateRequest(twilioAuthToken, signature, webhookUrl, req.body);
      if (!isValid) {
        return res.status(403).send('<Response></Response>');
      }
    } catch { /* skip validation if twilio not installed */ }
  }
  next();
}, handleWhatsAppWebhook);

// Health check for Twilio webhook verification
router.get('/webhook', (req, res) => {
  res.send('<Response><Message>MindGuard AI WhatsApp Bot is active 🧠💙</Message></Response>');
});

module.exports = router;
