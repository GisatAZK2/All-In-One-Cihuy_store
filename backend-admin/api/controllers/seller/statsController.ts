const { DateTime } = require('luxon');
const NodeCache = require('node-cache');
const OrderModel = require('../../models/OrderModel');
const { parseSellerCookie, parseUserCookie } = require('../../utils/sessionHelper');

const statsCache = new NodeCache();

function safeParseImageUrl(data) {
  if (!data) return null;
  if (Array.isArray(data)) return data[0] || null;
  try {
    const parsed = JSON.parse(data);
    if (Array.isArray(parsed) && parsed.length > 0) return parsed[0];
    return typeof parsed === 'string' ? parsed : null;
  } catch {
    return data;
  }
}

function parseRangeQuery(range) {
  if (!range) return null;
  const lower = range.toLowerCase();
  if (lower === 'today') return { type: 'preset', preset: 'today' };
  if (lower === 'yesterday') return { type: 'preset', preset: 'yesterday' };
  if (lower.endsWith('days')) return { type: 'days', days: parseInt(range, 10) };
  if (lower.endsWith('weeks')) return { type: 'weeks', weeks: parseInt(range, 10) };
  if (lower.endsWith('month')) return { type: 'months', months: 1 };
  if (lower.endsWith('year')) return { type: 'years', years: 1 };
  if (lower.endsWith('years')) return { type: 'years', years: parseInt(range, 10) };
  return null;
}

async function getHistoryOrderByDay(req, res) {
  try {
    const cookieSeller = parseSellerCookie(req);
    const cookieUser = parseUserCookie(req);
    const sellerId = cookieSeller?.id || req.query.seller_id || cookieUser?.seller_id;
    if (!sellerId) return res.status(401).json({ message: '❌ Harus login sebagai seller atau sertakan seller_id.' });

    let startDate;
    let endDate;
    const { start, end, range, days } = req.query;
    const now = DateTime.now().setZone('Asia/Jakarta');

    if (start && end) {
      startDate = DateTime.fromISO(start, { zone: 'Asia/Jakarta' }).startOf('day');
      endDate = DateTime.fromISO(end, { zone: 'Asia/Jakarta' }).endOf('day');
      if (!startDate.isValid || !endDate.isValid) {
        return res.status(400).json({ message: '❌ Format tanggal tidak valid. Gunakan YYYY-MM-DD.' });
      }
    } else if (range || days) {
      const rangeSpec = parseRangeQuery(range || `${days}days`);
      endDate = now.endOf('day');
      if (!rangeSpec) startDate = endDate.minus({ days: 6 }).startOf('day');
      else if (rangeSpec.type === 'preset') {
        if (rangeSpec.preset === 'today') {
          startDate = now.startOf('day');
          endDate = now.endOf('day');
        } else {
          startDate = now.minus({ days: 1 }).startOf('day');
          endDate = now.minus({ days: 1 }).endOf('day');
        }
      } else if (rangeSpec.type === 'days') startDate = endDate.minus({ days: rangeSpec.days - 1 }).startOf('day');
      else if (rangeSpec.type === 'weeks') startDate = endDate.minus({ weeks: rangeSpec.weeks }).startOf('day');
      else if (rangeSpec.type === 'months') startDate = endDate.minus({ months: rangeSpec.months }).startOf('day');
      else if (rangeSpec.type === 'years') startDate = endDate.minus({ years: rangeSpec.years }).startOf('day');
      else startDate = endDate.minus({ days: 6 }).startOf('day');
    } else {
      endDate = now.endOf('day');
      startDate = endDate.minus({ days: 6 }).startOf('day');
    }

    const statsRows = await OrderModel.findSellerDailyStats(sellerId, startDate.toISODate(), endDate.toISODate());
    const statsMap: Record<string, any> = {};
    statsRows.forEach((r) => {
      const key = DateTime.fromISO(String(r.date), { zone: 'Asia/Jakarta' }).toISODate();
      statsMap[key] = {
        orders_count: Number(r.orders_count || 0),
        new_customers_count: Number(r.new_customers_count || 0),
        total_sales: Number(r.total_sales || 0),
      };
    });

    const perDay = [];
    let cursor = startDate;
    let cumulativeSales = 0;
    let cumulativeOrders = 0;
    while (cursor <= endDate) {
      const key = cursor.toISODate();
      const row = statsMap[key] || { orders_count: 0, new_customers_count: 0, total_sales: 0 };
      cumulativeSales += row.total_sales;
      cumulativeOrders += row.orders_count;
      perDay.push({
        date: key,
        orders_count: row.orders_count,
        new_customers_count: row.new_customers_count,
        total_sales: +row.total_sales.toFixed(2),
        cumulative_sales: +cumulativeSales.toFixed(2),
        cumulative_orders: cumulativeOrders,
      });
      cursor = cursor.plus({ days: 1 });
    }

    return res.status(200).json({
      message: '✅ Statistik berhasil diambil.',
      seller_id: sellerId,
      range: { start: startDate.toISODate(), end: endDate.toISODate() },
      summary: {
        total_days: perDay.length,
        total_orders: perDay.reduce((s, r) => s + r.orders_count, 0),
        total_new_customers: perDay.reduce((s, r) => s + r.new_customers_count, 0),
        total_sales: +perDay.reduce((s, r) => s + r.total_sales, 0).toFixed(2),
      },
      per_day: perDay,
    });
  } catch (err) {
    return res.status(500).json({ message: '❌ Terjadi kesalahan server.', error: err.message });
  }
}

async function getDailyOrders(req, res) {
  try {
    const sellerInfo = parseSellerCookie(req);
    if (!sellerInfo?.id) return res.status(401).json({ message: '❌ Harus login sebagai seller untuk melihat order harian.' });

    const zone = 'Asia/Jakarta';
    const startOfDay = DateTime.now().setZone(zone).startOf('day').toISO();
    const endOfDay = DateTime.now().setZone(zone).endOf('day').toISO();
    const cacheKey = `orders:seller:daily:${sellerInfo.id}:${startOfDay}`;
    const cached = statsCache.get(cacheKey);
    if (cached) return res.status(200).json({ message: '✅ Daftar order harian berhasil diambil (cache).', orders: cached });

    const ordersData = await OrderModel.findBySeller(sellerInfo.id, { startIso: startOfDay, endIso: endOfDay });
    if (!ordersData.length) return res.status(200).json({ message: '✅ Tidak ada order hari ini.', orders: [] });

    const detailItems = await OrderModel.findOrderDetailsItems(ordersData.map((o) => o.id));
    const itemsByOrder: Record<string, any> = {};
    detailItems.forEach((item) => {
      if (!itemsByOrder[item.order_id]) itemsByOrder[item.order_id] = [];
      itemsByOrder[item.order_id].push({
        order_item_id: item.order_item_id,
        product_id: item.product_id,
        product_name: item.product_name,
        product_image_url: safeParseImageUrl(item.product_image_url),
        quantity: item.quantity ?? 0,
        price_per_item: item.variant_final_price ?? item.final_price ?? item.product_price,
        discount_percentage: item.variant_discount_percentage ?? item.discount_percentage ?? 0,
        variant: item.variant_id
          ? {
              id: item.variant_id,
              variant_name: item.variant_name,
              variant_image_url: item.variant_image_url,
              variant_price: item.variant_price,
              variant_final_price: item.variant_final_price,
              variant_discount_percentage: item.variant_discount_percentage,
            }
          : null,
      });
    });

    const orders = ordersData.map((order) => {
      const buyerInfo =
        typeof order.buyer_address === 'string' ? JSON.parse(order.buyer_address) : order.buyer_address;
      return {
        id: order.id,
        status: order.status,
        created_at: order.created_at,
        buyer_info: { username: buyerInfo?.username ?? null },
        order_items: itemsByOrder[order.id] || [],
      };
    });

    statsCache.set(cacheKey, orders);
    return res.status(200).json({
      message: '✅ Daftar order harian seller berhasil diambil.',
      orders,
      range: { startOfDay, endOfDay },
    });
  } catch (err) {
    return res.status(500).json({ message: '❌ Terjadi kesalahan server.', error: err.message });
  }
}

module.exports = { getDailyOrders, getHistoryOrderByDay };
