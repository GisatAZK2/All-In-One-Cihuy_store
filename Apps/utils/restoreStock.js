const cron = require('node-cron');
const { DateTime } = require('luxon');
const DiscountModel = require('../models/DiscountModel');
const ProductModel = require('../models/ProductModel');
const { isDatabaseConfigured } = require('../database/provider');

async function restoreEventStock() {
  const now = DateTime.utc().toISO();
  const finishedEvents = await DiscountModel.findFinishedEvents(now);
  if (!finishedEvents?.length) return;

  for (const event of finishedEvents) {
    const eventProducts = await DiscountModel.findEventProductsByEventId(event.id);
    for (const ep of eventProducts) {
      if (ep.variant_id) {
        await ProductModel.incrementVariantStock(ep.variant_id, ep.event_stock || 0);
      } else {
        await ProductModel.incrementProductStock(ep.product_id, ep.event_stock || 0);
      }
    }
    await DiscountModel.deleteEventProducts({ eventId: event.id });
  }
}

async function restoreFlashSaleStock() {
  const now = DateTime.utc().toISO();
  const finishedFlashSales = await DiscountModel.findExpiredFlashSales(now);
  if (!finishedFlashSales?.length) return;

  for (const fs of finishedFlashSales) {
    const fsProducts = await DiscountModel.findFlashSaleProductsByFilter({ flashSaleId: fs.id });
    for (const fsp of fsProducts) {
      if (fsp.variant_id) {
        await ProductModel.incrementVariantStock(fsp.variant_id, fsp.flash_stock || 0);
      } else {
        await ProductModel.incrementProductStock(fsp.product_id, fsp.flash_stock || 0);
      }
    }
    await DiscountModel.deleteFlashSaleProductsByFlashSaleIds([fs.id]);
    await DiscountModel.deleteFlashSaleById(fs.id);
  }
}

let scheduled = false;

function startCronJobs() {
  if (scheduled) return;
  scheduled = true;

  cron.schedule('* * * * *', async () => {
    if (!isDatabaseConfigured()) return;
    try {
      await restoreEventStock();
      await restoreFlashSaleStock();
    } catch (err) {
      console.error('[CRON ERROR]', err.message);
    }
  });
}

module.exports = startCronJobs;
module.exports.restoreEventStock = restoreEventStock;
module.exports.restoreFlashSaleStock = restoreFlashSaleStock;
