const axios = require('axios');
const PDFDocument = require('pdfkit');
const QRCode = require('qrcode');
const OrderModel = require('../../models/OrderModel');
const { parseSellerCookie } = require('../../utils/sessionHelper');

async function generateAwb(req, res) {
  try {
    const sellerInfo = parseSellerCookie(req);
    if (!sellerInfo?.id) return res.status(401).json({ message: '❌ Harus login sebagai seller.' });

    const { orderIds } = req.body;
    if (!Array.isArray(orderIds) || orderIds.length === 0) {
      return res.status(400).json({ message: '⚠️ Harap berikan array orderIds yang valid.' });
    }

    const ordersData = await OrderModel.findByIdsAndSeller(orderIds, sellerInfo.id);
    if (!ordersData.length) {
      return res.status(404).json({ message: '❌ Order tidak ditemukan atau tidak milik seller ini.' });
    }

    await OrderModel.updateStatusMany(orderIds, sellerInfo.id, 'sedang di kemas');

    const [orderItems, detailItems] = await Promise.all([
      OrderModel.findOrderItems(orderIds),
      OrderModel.findOrderDetailsItems(orderIds),
    ]);

    const itemsByOrder: Record<string, any> = {};
    detailItems.forEach((item) => {
      if (!itemsByOrder[item.order_id]) itemsByOrder[item.order_id] = [];
      const oi = orderItems.find(
        (x) => x.order_id === item.order_id && x.product_id === item.product_id && x.variant_id === item.variant_id
      );
      itemsByOrder[item.order_id].push({
        product_name: item.product_name,
        quantity: oi?.quantity || 0,
        variant_name: item.variant_name || null,
      });
    });

    const qrCodes: Record<string, any> = {};
    for (const order of ordersData) {
      try {
        qrCodes[order.id] = await QRCode.toDataURL(
          JSON.stringify({ orderId: order.id, sellerId: sellerInfo.id, date: order.created_at }),
          { width: 100 }
        );
      } catch {
        qrCodes[order.id] = null;
      }
    }

    let logoBuffer = null;
    try {
      const response = await axios.get(
        'https://hihfiptclwrwuklojdec.supabase.co/storage/v1/object/public/store-photos/BG-Logo-Aplikasi.png',
        { responseType: 'arraybuffer', timeout: 5000 }
      );
      logoBuffer = Buffer.from(response.data);
    } catch {
      logoBuffer = null;
    }

    const generatePDFPage = (doc, order) => {
      const buyerAddress =
        typeof order.buyer_address === 'string' ? JSON.parse(order.buyer_address) : order.buyer_address || {};
      const sellerAddress =
        typeof order.seller_address === 'string' ? JSON.parse(order.seller_address) : order.seller_address || {};

      const buyerFullAddress = [
        buyerAddress?.alamat_lengkap, buyerAddress?.kelurahan, buyerAddress?.kecamatan,
        buyerAddress?.kota_kabupaten, buyerAddress?.provinsi, buyerAddress?.kode_pos,
      ]
        .filter(Boolean)
        .join(', ');

      const sellerFullAddress = [
        sellerAddress?.store_address, sellerAddress?.kelurahan, sellerAddress?.kecamatan,
        sellerAddress?.kota_kabupaten, sellerAddress?.provinsi, sellerAddress?.kode_pos,
      ]
        .filter(Boolean)
        .join(', ');

      const itemsList = itemsByOrder[order.id] || [];
      const isDelivery = (order.pickup_method || '').toLowerCase() === 'diantar';
      const hAddr = isDelivery
        ? doc.heightOfString(buyerFullAddress, { width: 105 })
        : doc.heightOfString(sellerFullAddress, { width: 105 });

      doc.lineWidth(1).rect(18, 18, 216, 360).strokeColor('#d1d5db').stroke();
      doc.rect(18, 18, 216, 32).fillColor('#fbbf24').fill();
      if (logoBuffer) doc.image(logoBuffer, 20, 20, { width: 25, height: 25 });
      doc.fontSize(14).font('Helvetica-Bold').fillColor('#1e40af').text('SHIPPING LABEL', 55, 22);
      doc.fontSize(8).font('Helvetica').fillColor('#1e40af').text(`ID: ${order.id}`, 55, 38);
      doc.roundedRect(180, 22, 40, 15, 4).fillColor('#1e40af').fill();
      doc.fontSize(8).font('Helvetica-Bold').fillColor('#ffffff').text((order.pickup_method || '').toUpperCase(), 180, 27, {
        align: 'center',
        width: 40,
      });

      let receiverBottom = 110;
      let senderBottom = 110;
      if (isDelivery) {
        doc.fontSize(8).font('Helvetica-Bold').fillColor('#1d4ed8').text('Penerima', 20, 60);
        let yAddr = 75;
        doc.fontSize(10).font('Helvetica-Bold').fillColor('#000').text(order.buyer?.nama_penerima || order.buyer?.username || '-', 25, yAddr, { width: 95 });
        yAddr += 10;
        doc.fontSize(7).font('Helvetica').text(buyerFullAddress, 25, yAddr, { width: 105 });
        yAddr += hAddr;
        doc.fontSize(7).text(`Telp: ${order.buyer?.no_telepon || '-'}`, 25, yAddr, { width: 105 });
        receiverBottom = yAddr + 5;

        doc.fontSize(8).font('Helvetica-Bold').fillColor('#1d4ed8').text('Pengirim', 140, 60);
        const hSend = doc.heightOfString(sellerFullAddress, { width: 85 });
        doc.fontSize(10).font('Helvetica-Bold').fillColor('#000').text(sellerInfo.store_name || 'Toko Anda', 145, 75, { width: 85 });
        doc.fontSize(7).font('Helvetica').text(sellerFullAddress, 145, 87, { width: 85 });
        senderBottom = 87 + hSend + 5;
      } else {
        doc.fontSize(8).font('Helvetica-Bold').fillColor('#1d4ed8').text('Instruksi Pengambilan', 20, 60);
        doc.fontSize(10).font('Helvetica-Bold').fillColor('#000').text('Ambil di Toko', 25, 75, { width: 95 });
        doc.fontSize(7).font('Helvetica').text(sellerFullAddress, 25, 90, { width: 105 });
        doc.fontSize(8).font('Helvetica-Bold').fillColor('#1d4ed8').text('Penerima', 140, 60);
        doc.fontSize(10).font('Helvetica-Bold').fillColor('#000').text(order.buyer?.nama_penerima || order.buyer?.username || '-', 145, 75, { width: 85 });
        doc.fontSize(7).font('Helvetica').text(`Telp: ${order.buyer?.no_telepon || '-'}`, 145, 87, { width: 85 });
      }

      let yStart = Math.max(receiverBottom, senderBottom) + 5;
      doc.roundedRect(18, yStart - 5, 216, 20, 4).fillColor('#fbbf24').fill();
      doc.fontSize(9).font('Helvetica-Bold').fillColor('#1e40af').text('DETAIL PRODUK', 25, yStart);
      let y = yStart + 15;

      itemsList.forEach((item, index) => {
        if (index % 2 === 0) doc.rect(20, y, 205, 20).fillColor('#f3f4f6').fill();
        doc.fontSize(9).font('Helvetica-Bold').fillColor('#000').text(item.product_name, 25, y + 5, { width: 150 });
        if (item.variant_name) doc.fontSize(7).font('Helvetica').fillColor('#6b7280').text(item.variant_name, 25, y + 15, { width: 150 });
        doc.fontSize(9).font('Helvetica-Bold').fillColor('#000').text(`x ${item.quantity}`, 175, y + 5, { align: 'right', width: 45 });
        y += item.variant_name ? 25 : 20;
      });

      if (isDelivery) {
        doc.roundedRect(20, y + 10, 95, 30, 4).fillColor('#dbeafe').fill();
        doc.fontSize(8).fillColor('#1d4ed8').text('Total Harga', 25, y + 15);
        doc.fontSize(10).font('Helvetica-Bold').fillColor('#1e40af').text(`Rp ${Number(order.total_price).toLocaleString()}`, 25, y + 25);
        doc.roundedRect(130, y + 10, 95, 30, 4).fillColor('#dbeafe').fill();
        doc.fontSize(8).fillColor('#1d4ed8').text('Ongkir', 135, y + 15);
        doc.fontSize(10).font('Helvetica-Bold').fillColor('#1e40af').text(`Rp ${(order.shipping_cost ?? 10000).toLocaleString()}`, 135, y + 25);
      } else {
        doc.roundedRect(20, y + 10, 205, 20, 4).fillColor('#fef3c7').fill();
        doc.fontSize(8).fillColor('#92400e').text('Pembayaran dilakukan di toko', 25, y + 15);
      }

      doc.rect(18, 310, 216, 68).fillColor('#f1f5f9').fill();
      doc.fontSize(8).fillColor('#6b7280').text(`Dicetak: ${new Date().toLocaleDateString('id-ID')}`, 20, 320);
      doc.fontSize(8).fillColor('#6b7280').text(`ID Order: ${order.id}`, 20, 330);
      if (qrCodes[order.id]) {
        doc.image(qrCodes[order.id], 178, 315, { width: 40, height: 40 });
        doc.fontSize(7).fillColor('#6b7280').text('Scan QR untuk verifikasi', 178, 360, { align: 'center', width: 50 });
      }
    };

    const pdfBuffer = await new Promise((resolve) => {
      const doc = new PDFDocument({ size: [252, 400], margin: 10 });
      const buffers = [];
      doc.on('data', buffers.push.bind(buffers));
      doc.on('end', () => resolve(Buffer.concat(buffers)));
      ordersData.forEach((order, idx) => {
        if (idx > 0) doc.addPage();
        generatePDFPage(doc, order);
      });
      doc.end();
    });

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename=shipping-labels${ordersData.length === 1 ? `-${ordersData[0].id}` : ''}.pdf`
    );
    return res.send(pdfBuffer);
  } catch (err) {
    return res.status(500).json({ message: '❌ Terjadi kesalahan server', error: err.message });
  }
}

module.exports = { generateAwb };
