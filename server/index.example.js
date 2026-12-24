/**
 * Minimal contact API example (Express).
 * Install: npm i express cors dotenv
 * Run: node server/index.example.js
 *
 * This shows where to plug:
 * - email notifications (e.g. Resend/Nodemailer)
 * - Telegram notifications (Bot API)
 * - database save (Mongo/Postgres/etc.)
 */
const express = require('express');
const cors = require('cors');

const app = express();
app.use(cors());
app.use(express.json());

app.post('/api/contact', async (req, res) => {
  const { name, contact, service, message } = req.body || {};
  if (!name || !contact || !service || !message) {
    return res.status(400).json({ ok: false, error: 'Missing required fields' });
  }

  // TODO: Save to database here

  // TODO: Send Telegram notification
  // await fetch(`https://api.telegram.org/bot${process.env.TELEGRAM_BOT_TOKEN}/sendMessage`, { ... })

  // TODO: Send email notification (Resend/Nodemailer/etc.)

  console.log('New inquiry:', { name, contact, service, message });
  return res.json({ ok: true });
});

const port = process.env.PORT || 3001;
app.listen(port, () => console.log(`API listening on http://localhost:${port}`));
