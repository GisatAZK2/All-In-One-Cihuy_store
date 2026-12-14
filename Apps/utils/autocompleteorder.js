const cron = require('node-cron');
const OrderModel = require('../models/OrderModel');
const { isDatabaseConfigured } = require('../database/provider');

async function runAutoCompleteOrders() {
  if (!isDatabaseConfigured()) return 0;

  const expiredOrders = await OrderModel.findExpiredReceived(new Date().toISOString());
  if (!expiredOrders?.length) return 0;

  let completedCount = 0;
  for (const order of expiredOrders) {
    const ratingDeadline = new Date();
    ratingDeadline.setDate(ratingDeadline.getDate() + 1);

    try {
      await OrderModel.updateById(order.id, {
        status: 'diterima oleh pembeli',
        rating_deadline: ratingDeadline.toISOString(),
      });
      completedCount += 1;
      console.log(`✅ Order ${order.id} auto confirmed jadi 'diterima oleh pembeli'`);
    } catch (err) {
      console.error(`⚠ Gagal auto confirm order ${order.id}:`, err.message);
    }
  }
  return completedCount;
}

let scheduled = false;

function startAutoCompleteCron() {
  if (scheduled) return;
  scheduled = true;
  cron.schedule('*/10 * * * *', async () => {
    try {
      await runAutoCompleteOrders();
    } catch (err) {
      console.error('❌ Auto-complete cron error:', err.message);
    }
  });
}

module.exports = { startAutoCompleteCron, runAutoCompleteOrders };
