// worker/queues/reportProcessor.js — BullMQ report-queue worker
// Handles async PDF generation for invoices and session reports.
// Flow: API enqueues job → worker generates PDF → stores result in Redis (TTL 1h) → client polls

const { Worker } = require('bullmq');
const logger = require('../logger');

const REPORT_RESULT_TTL = 60 * 60; // 1 hour — client must download within this window

async function processReportJob(job) {
  const { type, bookingId, userId } = job.data;

  // Lazy-load to avoid circular deps at module load time
  const Booking = require('../../models/Booking');
  const { generateInvoicePDF, generateSessionReportPDF } = require('../../utils/pdfGenerator');

  let pdfBuffer;

  if (type === 'invoice') {
    const booking = await Booking.findById(bookingId)
      .populate('doctorId', 'name category degree')
      .populate('userId', 'displayName');
    if (!booking) throw new Error(`Booking not found: ${bookingId}`);

    const invoice = {
      invoiceId: booking.invoiceId,
      date: booking.createdAt,
      sessionDate: booking.date,
      sessionTime: booking.time,
      duration: booking.duration,
      mode: booking.mode,
      patient: booking.userId?.displayName || 'Anonymous',
      doctor: booking.doctorId?.name || 'Doctor',
      doctorCategory: booking.doctorId?.category || '',
      amount: booking.amount,
      tax: Math.round(booking.amount * 0.18),
      total: Math.round(booking.amount * 1.18),
      paymentStatus: booking.paymentStatus,
      paymentMethod: booking.paymentMethod,
    };
    pdfBuffer = await generateInvoicePDF(invoice);

  } else if (type === 'session_report') {
    const SessionSummary = require('../../models/SessionSummary');
    const booking = await Booking.findById(bookingId).select('userId doctorId');
    const summary = await SessionSummary.findOne({ bookingId }).populate('doctorId', 'name category');
    if (!summary) throw new Error(`Session summary not found for booking: ${bookingId}`);
    pdfBuffer = await generateSessionReportPDF(summary, booking);

  } else {
    throw new Error(`Unknown report type: ${type}`);
  }

  // Store result in Redis with TTL — base64 encoded for JSON serialisation
  const redis = require('../../utils/redisClient');
  const resultKey = `report:result:${job.id}`;
  await redis.set(resultKey, pdfBuffer.toString('base64'), 'EX', REPORT_RESULT_TTL);

  logger.info(`Report generated: type=${type} bookingId=${bookingId} size=${pdfBuffer.length}B`, { job: 'reportProcessor' });
  return { resultKey, size: pdfBuffer.length };
}

function startReportWorker(connection) {
  if (!connection) {
    logger.warn('BullMQ: report worker not started — no Redis connection');
    return null;
  }

  // concurrency=2 — PDF generation is CPU-bound, keep it low
  const worker = new Worker('report-queue', processReportJob, {
    connection,
    concurrency: 2,
  });

  worker.on('completed', (job, result) => {
    logger.info(`Report job completed: ${job.id} type=${job.data.type} size=${result?.size}B`, { job: 'reportProcessor' });
  });

  worker.on('failed', (job, err) => {
    logger.error(`Report job failed: ${job?.id} type=${job?.data?.type} — ${err.message}`, { job: 'reportProcessor' });
  });

  worker.on('error', (err) => {
    logger.error('Report worker error: ' + err.message, { job: 'reportProcessor' });
  });

  logger.info('BullMQ: report-queue worker started (concurrency=2)');
  return worker;
}

module.exports = { startReportWorker };
