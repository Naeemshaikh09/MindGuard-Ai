// worker/queues/emailProcessor.js — BullMQ email-queue worker
// Handles: welcome emails, booking confirmations, session summaries, weekly reports
// Dead-letter: after 3 failed attempts the job moves to the failed set (visible in Bull Board)

const { Worker } = require('bullmq');
const nodemailer = require('nodemailer');
const logger = require('../logger');

const JOB_TYPES = {
  WELCOME: 'welcome',
  BOOKING_CONFIRMATION: 'booking_confirmation',
  SESSION_SUMMARY: 'session_summary',
  WEEKLY_REPORT: 'weekly_report',
  GENERIC: 'generic',
};

function createTransporter() {
  return nodemailer.createTransport({
    service: 'gmail',
    auth: { user: process.env.ALERT_EMAIL, pass: process.env.ALERT_EMAIL_PASSWORD },
  });
}

async function processEmailJob(job) {
  const { type, to, subject, html } = job.data;

  if (!to || !subject || !html) {
    throw new Error(`Email job missing required fields: to=${to}, subject=${subject}`);
  }

  const transporter = createTransporter();
  await transporter.sendMail({
    from: `"MindGuard AI" <${process.env.ALERT_EMAIL}>`,
    to,
    subject,
    html,
  });

  logger.info(`Email sent: type=${type} to=${to}`, { job: 'emailProcessor' });
}

function startEmailWorker(connection) {
  if (!connection) {
    logger.warn('BullMQ: email worker not started — no Redis connection');
    return null;
  }

  const worker = new Worker('email-queue', processEmailJob, {
    connection,
    concurrency: 5,
  });

  worker.on('completed', (job) => {
    logger.info(`Email job completed: ${job.id} type=${job.data.type}`, { job: 'emailProcessor' });
  });

  worker.on('failed', (job, err) => {
    logger.error(`Email job failed: ${job?.id} type=${job?.data?.type} — ${err.message}`, { job: 'emailProcessor' });
  });

  worker.on('error', (err) => {
    logger.error('Email worker error: ' + err.message, { job: 'emailProcessor' });
  });

  logger.info('BullMQ: email-queue worker started (concurrency=5)');
  return worker;
}

module.exports = { startEmailWorker, JOB_TYPES };
