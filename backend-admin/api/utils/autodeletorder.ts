const cron = require('node-cron');
const OrderModel = require('../models/OrderModel');
const { isDatabaseConfigured } = require('../database/provider');

async function runAutoDeleteOrders() {
  if (!isDatabaseConfigured()) return { expiredDeleted: 0, canceledDeleted: 0 };

  const { expiredIds, canceledIds } = await OrderModel.findExpiredCompletedAndCanceled(
    new Date().toISOString()
  );

  if (expiredIds.length > 0) {
    await OrderModel.deleteWithItems(expiredIds);
    console.log(`🗑️ ${expiredIds.length} order expired berhasil dihapus.`);
  }

  if (canceledIds.length > 0) {
    await OrderModel.deleteWithItems(canceledIds);
    console.log(`🗑️ ${canceledIds.length} order dibatalkan berhasil dihapus.`);
  }

  return {
    expiredDeleted: expiredIds.length,
    canceledDeleted: canceledIds.length,
  };
}

let scheduled = false;

function startAutoDeleteCron() {
  if (scheduled) return;
  scheduled = true;
  cron.schedule('0 * * * *', async () => {
    try {
      await runAutoDeleteOrders();
    } catch (err) {
      console.error('❌ Auto-delete cron job error:', err.message);
    }
  });
}

module.exports = { startAutoDeleteCron, runAutoDeleteOrders };
