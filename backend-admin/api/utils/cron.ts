const cron = require('node-cron');
const { DateTime } = require('luxon');
const DiscountModel = require('../models/DiscountModel');
const ProductModel = require('../models/ProductModel');
const SystemModel = require('../models/SystemModel');
const { isDatabaseConfigured } = require('../database/provider');

async function generateSessionsForDay(targetDay) {
  const isSpecialDate = targetDay.day === targetDay.month;
  const sessions = isSpecialDate
    ? [
        { start: '00:00', end: '04:00' },
        { start: '04:00', end: '08:00' },
        { start: '08:00', end: '12:00' },
        { start: '12:00', end: '16:00' },
        { start: '16:00', end: '20:00' },
        { start: '20:00', end: '00:00' },
      ]
    : [
        { start: '00:00', end: '12:00' },
        { start: '12:00', end: '18:00' },
        { start: '18:00', end: '00:00' },
      ];

  for (const s of sessions) {
    const [startH, startM] = s.start.split(':').map(Number);
    const [endH, endM] = s.end.split(':').map(Number);
    const startTime = targetDay.set({ hour: startH, minute: startM, second: 0, millisecond: 0 });
    let endTime = targetDay.set({ hour: endH, minute: endM, second: 0, millisecond: 0 });
    if (s.end === '00:00') endTime = endTime.plus({ days: 1 });

    await DiscountModel.createFlashSale({
      name: `Flash Sale ${startTime.toFormat('dd LLL yyyy HH:mm')}`,
      start_time: startTime.toUTC().toISO(),
      end_time: endTime.toUTC().toISO(),
      timezone: 'Asia/Jakarta',
      status: 'active',
    });
  }
}

async function deactivateExpiredFlashSales() {
  if (!isDatabaseConfigured()) return 0;

  const now = DateTime.now().setZone('Asia/Jakarta').toISO();
  const expiredSessions = await DiscountModel.findExpiredFlashSales(now, 'active');
  if (!expiredSessions?.length) return 0;

  const expiredIds = expiredSessions.map((s) => s.id);
  const expiredProducts = await DiscountModel.findFlashSaleProductsByFilter({
    flashSaleIds: expiredIds,
  });

  for (const p of expiredProducts) {
    try {
      if (p.variant_id) {
        await ProductModel.incrementVariantStock(p.variant_id, p.flash_stock || 0);
      } else {
        await ProductModel.incrementProductStock(p.product_id, p.flash_stock || 0);
      }
    } catch (err) {
      console.error('❌ Gagal kembalikan stok flash sale:', err.message);
    }
  }

  await DiscountModel.deleteFlashSaleProductsByFlashSaleIds(expiredIds);
  await DiscountModel.disableFlashSales(expiredIds);
  console.log(`🔄 Nonaktifkan ${expiredIds.length} sesi flash sale & kembalikan stok.`);
  return expiredIds.length;
}

async function ensureMonthlyFlashSalesGenerated() {
  if (!isDatabaseConfigured()) return false;

  const flagVal = await SystemModel.getFlag('last_flashsale_generate');
  const now = DateTime.now().setZone('Asia/Jakarta');

  if (flagVal) {
    const lastGenerated = DateTime.fromISO(flagVal);
    if (lastGenerated.isValid && now.diff(lastGenerated, 'days').toObject().days < 30) {
      return false;
    }
  }

  console.log('⚡ Generate sesi flash sale 1 bulan ke depan...');
  for (let i = 0; i < 30; i += 1) {
    await generateSessionsForDay(now.plus({ days: i }));
  }

  await SystemModel.setFlag('last_flashsale_generate', now.toISO());
  return true;
}

let scheduled = false;

function startFlashSaleCron() {
  if (!scheduled) {
    scheduled = true;
    cron.schedule('0 * * * *', async () => {
      try {
        await deactivateExpiredFlashSales();
      } catch (err) {
        console.error('❌ Flash sale cron error:', err.message);
      }
    });
  }

  if (process.env.AUTO_GENERATE_FLASHSALES === 'true' && isDatabaseConfigured()) {
    ensureMonthlyFlashSalesGenerated().catch((err) => {
      console.error('❌ Gagal inisialisasi sesi flash sale:', err.message);
    });
  }
}

module.exports = {
  generateSessionsForDay,
  deactivateExpiredFlashSales,
  ensureMonthlyFlashSalesGenerated,
  startFlashSaleCron,
};
