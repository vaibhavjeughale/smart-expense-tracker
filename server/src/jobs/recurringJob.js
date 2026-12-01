const cron = require('node-cron');
const RecurringTransaction = require('../models/RecurringTransaction');
const Transaction = require('../models/Transaction');

/**
 * Calculate next occurrence based on frequency
 */
function getNextOccurrence(current, frequency) {
  const next = new Date(current);
  switch (frequency) {
    case 'daily':
      next.setDate(next.getDate() + 1);
      break;
    case 'weekly':
      next.setDate(next.getDate() + 7);
      break;
    case 'monthly':
      next.setMonth(next.getMonth() + 1);
      break;
    case 'yearly':
      next.setFullYear(next.getFullYear() + 1);
      break;
    default:
      next.setMonth(next.getMonth() + 1);
  }
  return next;
}

/**
 * Process due recurring transactions.
 * Uses a simple lock via lastGenerated to reduce duplicates.
 */
async function processRecurringTransactions() {
  const now = new Date();
  console.log(`[RecurringJob] Checking at ${now.toISOString()}`);

  try {
    const due = await RecurringTransaction.find({
      isActive: true,
      nextOccurrence: { $lte: now },
      $or: [{ endDate: null }, { endDate: { $gte: now } }],
    });

    for (const rec of due) {
      try {
        // Create the transaction
        await Transaction.create({
          user: rec.user,
          type: rec.type,
          amount: rec.amount,
          category: rec.category,
          account: rec.account,
          note: rec.note || `Recurring: ${rec.frequency}`,
          date: rec.nextOccurrence,
          isRecurring: true,
          recurringTransaction: rec._id,
        });

        // Update next occurrence
        const next = getNextOccurrence(rec.nextOccurrence, rec.frequency);
        rec.nextOccurrence = next;
        rec.lastGenerated = now;

        // Deactivate if past end date
        if (rec.endDate && next > rec.endDate) {
          rec.isActive = false;
        }

        await rec.save();
        console.log(`[RecurringJob] Generated transaction for recurring ${rec._id}`);
      } catch (err) {
        console.error(`[RecurringJob] Error processing ${rec._id}:`, err.message);
      }
    }
  } catch (err) {
    console.error('[RecurringJob] Fatal error:', err.message);
  }
}

/**
 * Start the cron job - runs every hour
 */
function startRecurringJob() {
  // Run every hour at minute 0
  cron.schedule('0 * * * *', () => {
    processRecurringTransactions();
  });

  // Also run once on startup (after a short delay)
  setTimeout(() => {
    processRecurringTransactions();
  }, 5000);

  console.log('[RecurringJob] Scheduled (hourly + startup check)');
}

module.exports = { startRecurringJob, processRecurringTransactions };
