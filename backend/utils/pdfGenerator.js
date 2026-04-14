const PDFDocument = require('pdfkit');

// ─── Generate Invoice PDF ─────────────────────────────────────────────────────
function generateInvoicePDF(invoice) {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ margin: 50, size: 'A4' });
    const chunks = [];
    doc.on('data', c => chunks.push(c));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    // Header
    doc.rect(0, 0, doc.page.width, 80).fill('#6c63ff');
    doc.fillColor('white').fontSize(22).font('Helvetica-Bold').text('MindGuard Care', 50, 25);
    doc.fontSize(10).font('Helvetica').text('Mental Health Platform', 50, 52);
    doc.text('DPDP Act 2023 Compliant', doc.page.width - 200, 52, { align: 'right' });

    doc.fillColor('#1e293b').moveDown(2);

    // Invoice title
    doc.fontSize(18).font('Helvetica-Bold').text('TAX INVOICE', 50, 100);
    doc.fontSize(10).font('Helvetica').fillColor('#64748b');
    doc.text(`Invoice ID: ${invoice.invoiceId}`, 50, 125);
    doc.text(`Date: ${new Date(invoice.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}`, 50, 140);

    // Divider
    doc.moveTo(50, 165).lineTo(doc.page.width - 50, 165).strokeColor('#e2e8f0').stroke();

    // Bill to / From
    doc.fillColor('#1e293b').fontSize(11).font('Helvetica-Bold').text('Bill To:', 50, 180);
    doc.font('Helvetica').fontSize(10).fillColor('#475569');
    doc.text(invoice.patient, 50, 196);
    doc.text('MindGuard Care Platform', 50, 211);

    doc.fillColor('#1e293b').fontSize(11).font('Helvetica-Bold').text('Service Provider:', 300, 180);
    doc.font('Helvetica').fontSize(10).fillColor('#475569');
    doc.text(`Dr. ${invoice.doctor}`, 300, 196);
    doc.text(invoice.doctorCategory?.replace('_', ' ') || 'Therapist', 300, 211);

    // Session details table
    doc.moveTo(50, 240).lineTo(doc.page.width - 50, 240).strokeColor('#e2e8f0').stroke();
    doc.fillColor('#f8fafc').rect(50, 245, doc.page.width - 100, 25).fill();
    doc.fillColor('#475569').fontSize(9).font('Helvetica-Bold');
    doc.text('Description', 60, 252);
    doc.text('Date', 250, 252);
    doc.text('Duration', 350, 252);
    doc.text('Amount', doc.page.width - 120, 252);

    doc.moveTo(50, 270).lineTo(doc.page.width - 50, 270).strokeColor('#e2e8f0').stroke();
    doc.fillColor('#1e293b').font('Helvetica').fontSize(10);
    doc.text(`${invoice.mode?.toUpperCase() || 'VIDEO'} Therapy Session`, 60, 280);
    doc.text(invoice.sessionDate, 250, 280);
    doc.text(`${invoice.duration} min`, 350, 280);
    doc.text(`₹${invoice.amount}`, doc.page.width - 120, 280);

    // Totals
    doc.moveTo(50, 310).lineTo(doc.page.width - 50, 310).strokeColor('#e2e8f0').stroke();
    const rightCol = doc.page.width - 200;
    doc.fillColor('#475569').fontSize(10);
    doc.text('Subtotal:', rightCol, 320); doc.text(`₹${invoice.amount}`, doc.page.width - 100, 320, { align: 'right' });
    doc.text('GST (18%):', rightCol, 338); doc.text(`₹${invoice.tax}`, doc.page.width - 100, 338, { align: 'right' });
    doc.moveTo(rightCol, 355).lineTo(doc.page.width - 50, 355).strokeColor('#6c63ff').stroke();
    doc.fillColor('#6c63ff').font('Helvetica-Bold').fontSize(12);
    doc.text('Total:', rightCol, 362); doc.text(`₹${invoice.total}`, doc.page.width - 100, 362, { align: 'right' });

    // Payment status
    doc.fillColor('#16a34a').fontSize(10).font('Helvetica-Bold');
    doc.text(`Payment Status: ${invoice.paymentStatus?.toUpperCase() || 'PAID'}`, 50, 362);

    // Footer
    doc.moveTo(50, doc.page.height - 80).lineTo(doc.page.width - 50, doc.page.height - 80).strokeColor('#e2e8f0').stroke();
    doc.fillColor('#94a3b8').fontSize(8).font('Helvetica');
    doc.text('This is a computer-generated invoice. No signature required.', 50, doc.page.height - 65, { align: 'center' });
    doc.text('MindGuard Care | DPDP Act 2023 Compliant | support@mindguard.care', 50, doc.page.height - 50, { align: 'center' });

    doc.end();
  });
}

// ─── Generate Session Report PDF ─────────────────────────────────────────────
function generateSessionReportPDF(summary, booking) {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ margin: 50, size: 'A4' });
    const chunks = [];
    doc.on('data', c => chunks.push(c));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    // Header
    doc.rect(0, 0, doc.page.width, 80).fill('#6c63ff');
    doc.fillColor('white').fontSize(20).font('Helvetica-Bold').text('MindGuard Care', 50, 20);
    doc.fontSize(11).font('Helvetica').text('Post-Session Report', 50, 46);
    doc.text('Confidential — For Patient Use Only', doc.page.width - 250, 46, { align: 'right' });

    doc.fillColor('#1e293b').moveDown(2);

    // Session info
    doc.fontSize(14).font('Helvetica-Bold').text('Session Summary', 50, 100);
    doc.fontSize(10).font('Helvetica').fillColor('#64748b');
    if (booking) {
      doc.text(`Date: ${booking.date} at ${booking.time}`, 50, 120);
      doc.text(`Duration: ${booking.duration} minutes | Mode: ${booking.mode}`, 50, 135);
    }
    if (summary.doctorId) {
      doc.text(`Therapist: Dr. ${summary.doctorId.name} (${summary.doctorId.category?.replace('_', ' ')})`, 50, 150);
    }
    doc.text(`Generated: ${new Date(summary.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}`, 50, 165);

    doc.moveTo(50, 185).lineTo(doc.page.width - 50, 185).strokeColor('#e2e8f0').stroke();

    let y = 200;

    // Summary
    doc.fillColor('#1e293b').fontSize(12).font('Helvetica-Bold').text('Overview', 50, y); y += 18;
    doc.fontSize(10).font('Helvetica').fillColor('#475569');
    const summaryLines = doc.heightOfString(summary.summary, { width: doc.page.width - 100 });
    doc.text(summary.summary, 50, y, { width: doc.page.width - 100 }); y += summaryLines + 15;

    // Emotional themes
    if (summary.emotionalThemes?.length) {
      doc.fillColor('#1e293b').fontSize(12).font('Helvetica-Bold').text('Emotional Themes', 50, y); y += 18;
      doc.fontSize(10).font('Helvetica').fillColor('#475569');
      doc.text(summary.emotionalThemes.join(' · '), 50, y, { width: doc.page.width - 100 }); y += 25;
    }

    // Coping recommendations
    if (summary.copingRecommendations?.length) {
      doc.fillColor('#1e293b').fontSize(12).font('Helvetica-Bold').text('Coping Recommendations', 50, y); y += 18;
      doc.fontSize(10).font('Helvetica').fillColor('#475569');
      summary.copingRecommendations.forEach(r => {
        doc.text(`• ${r}`, 60, y, { width: doc.page.width - 110 }); y += 16;
      });
      y += 5;
    }

    // Next goals
    if (summary.nextGoals?.length) {
      doc.fillColor('#1e293b').fontSize(12).font('Helvetica-Bold').text('Goals for Next Session', 50, y); y += 18;
      doc.fontSize(10).font('Helvetica').fillColor('#475569');
      summary.nextGoals.forEach(g => {
        doc.text(`• ${g}`, 60, y, { width: doc.page.width - 110 }); y += 16;
      });
      y += 5;
    }

    // Risk + follow-up
    doc.fillColor('#1e293b').fontSize(12).font('Helvetica-Bold').text('Follow-up', 50, y); y += 18;
    doc.fontSize(10).font('Helvetica').fillColor('#475569');
    doc.text(`Risk Level: ${summary.riskLevel?.toUpperCase() || 'LOW'}`, 50, y); y += 16;
    doc.text(`Recommended Follow-up: ${summary.followUpInterval || '2 weeks'}`, 50, y); y += 16;

    // Emergency resources
    y += 10;
    doc.moveTo(50, y).lineTo(doc.page.width - 50, y).strokeColor('#e2e8f0').stroke(); y += 15;
    doc.fillColor('#dc2626').fontSize(10).font('Helvetica-Bold').text('Emergency Resources (India)', 50, y); y += 16;
    doc.fillColor('#475569').font('Helvetica').fontSize(9);
    doc.text('iCall: 9152987821 | Vandrevala Foundation: 1860-2662-345 | Emergency: 112', 50, y);

    // Footer
    doc.moveTo(50, doc.page.height - 60).lineTo(doc.page.width - 50, doc.page.height - 60).strokeColor('#e2e8f0').stroke();
    doc.fillColor('#94a3b8').fontSize(8).font('Helvetica');
    doc.text('This report is AI-generated and for informational purposes only. Not a medical diagnosis.', 50, doc.page.height - 45, { align: 'center' });
    doc.text('MindGuard Care | DPDP Act 2023 Compliant', 50, doc.page.height - 30, { align: 'center' });

    doc.end();
  });
}

module.exports = { generateInvoicePDF, generateSessionReportPDF, generateUserReportPDF };


// ─── Generate User Report PDF ─────────────────────────────────────────────────
async function generateUserReportPDF(userId) {
  const User = require('../models/User');
  const MoodLog = require('../models/MoodLog');
  const Assessment = require('../models/Assessment');
  const JournalEntry = require('../models/JournalEntry');

  // Fetch user data
  const [user, moods, assessments, journals] = await Promise.all([
    User.findById(userId).select('-password').lean(),
    MoodLog.find({ userId }).sort('-createdAt').limit(30).lean(),
    Assessment.find({ userId }).sort('-createdAt').limit(10).lean(),
    JournalEntry.find({ userId }).sort('-createdAt').limit(10).lean(),
  ]);

  if (!user) {
    throw new Error('User not found');
  }

  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ margin: 50, size: 'A4' });
    const chunks = [];
    doc.on('data', c => chunks.push(c));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    // Header
    doc.rect(0, 0, doc.page.width, 80).fill('#6c63ff');
    doc.fillColor('white').fontSize(22).font('Helvetica-Bold').text('MindGuard AI', 50, 25);
    doc.fontSize(10).font('Helvetica').text('Mental Health Progress Report', 50, 52);
    doc.text('DPDP Act 2023 Compliant', doc.page.width - 200, 52, { align: 'right' });

    doc.fillColor('#1e293b').moveDown(2);

    // Report title
    doc.fontSize(18).font('Helvetica-Bold').text('Progress Report', 50, 100);
    doc.fontSize(10).font('Helvetica').fillColor('#64748b');
    doc.text(`Generated: ${new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}`, 50, 125);
    doc.text(`User: ${user.displayName}`, 50, 140);

    // Divider
    doc.moveTo(50, 165).lineTo(doc.page.width - 50, 165).strokeColor('#e2e8f0').stroke();

    // Summary section
    doc.fillColor('#1e293b').fontSize(14).font('Helvetica-Bold').text('Summary', 50, 180);
    doc.fontSize(10).font('Helvetica').fillColor('#475569');
    doc.text(`Wellness Score: ${user.wellnessScore || 'N/A'}`, 50, 205);
    doc.text(`Current Risk Level: ${user.currentRiskLevel || 'N/A'}`, 50, 220);
    doc.text(`Streak Days: ${user.streakDays || 0}`, 50, 235);
    doc.text(`Total Mood Logs: ${moods.length}`, 50, 250);
    doc.text(`Total Assessments: ${assessments.length}`, 50, 265);
    doc.text(`Total Journal Entries: ${journals.length}`, 50, 280);

    // Mood trends section
    doc.fillColor('#1e293b').fontSize(14).font('Helvetica-Bold').text('Recent Mood Trends', 50, 310);
    
    let yPos = 335;
    moods.slice(0, 10).forEach((mood, index) => {
      if (yPos > doc.page.height - 100) {
        doc.addPage();
        yPos = 50;
      }
      
      doc.fontSize(9).font('Helvetica').fillColor('#475569');
      const date = new Date(mood.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
      doc.text(`${date}: ${mood.mood} (Score: ${mood.moodScore || 'N/A'})`, 60, yPos);
      
      if (mood.note) {
        doc.fontSize(8).fillColor('#94a3b8');
        doc.text(mood.note.substring(0, 80) + (mood.note.length > 80 ? '...' : ''), 60, yPos + 12);
        yPos += 30;
      } else {
        yPos += 18;
      }
    });

    // Assessment results section
    if (assessments.length > 0) {
      if (yPos > doc.page.height - 200) {
        doc.addPage();
        yPos = 50;
      } else {
        yPos += 20;
      }

      doc.fillColor('#1e293b').fontSize(14).font('Helvetica-Bold').text('Assessment Results', 50, yPos);
      yPos += 25;

      assessments.slice(0, 5).forEach((assessment) => {
        if (yPos > doc.page.height - 100) {
          doc.addPage();
          yPos = 50;
        }

        doc.fontSize(10).font('Helvetica-Bold').fillColor('#475569');
        const date = new Date(assessment.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
        doc.text(`${assessment.type} - ${date}`, 60, yPos);
        
        doc.fontSize(9).font('Helvetica').fillColor('#64748b');
        doc.text(`Score: ${assessment.totalScore}, Severity: ${assessment.severity}`, 60, yPos + 15);
        doc.text(`Risk Level: ${assessment.riskLevel}`, 60, yPos + 28);
        
        yPos += 50;
      });
    }

    // Footer
    doc.fontSize(8).fillColor('#94a3b8');
    doc.text(
      'This report is confidential and intended for personal use only. MindGuard AI - DPDP Act 2023 Compliant',
      50,
      doc.page.height - 50,
      { align: 'center', width: doc.page.width - 100 }
    );

    doc.end();
  });
}
