const express = require('express');
const jwt = require('jsonwebtoken');
const multer = require('multer');
const NotificationModel = require('../models/NotificationModel');
const KycAuditModel = require('../models/KycAuditModel');
const SellerModel = require('../models/SellerModel');
const UserModel = require('../models/UserModel');
const { uploadFile } = require('../services/storageService');
const { parseSellerCookie, parseUserCookie } = require('../utils/sessionHelper');

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
});

async function resolveBuyer(req: any) {
  const cookieUser = parseUserCookie(req);
  if (cookieUser?.id) return cookieUser;
  const auth = req.headers.authorization || '';
  if (auth.startsWith('Bearer ')) {
    try {
      const decoded: any = jwt.verify(auth.slice(7), process.env.JWT_SECRET);
      if (decoded?.id) return { id: decoded.id };
    } catch {
      return null;
    }
  }
  return null;
}

async function resolveSeller(req: any) {
  if (req.resolvedSellerInfo?.id) return req.resolvedSellerInfo;
  const sellerCookie = parseSellerCookie(req);
  if (sellerCookie?.id) return sellerCookie;
  const auth = req.headers.authorization || '';
  if (auth.startsWith('Bearer ')) {
    try {
      const decoded: any = jwt.verify(auth.slice(7), process.env.JWT_SECRET);
      if (decoded?.id) {
        const user = await UserModel.findById(decoded.id, ['id', 'email', 'verified']);
        if (user?.verified && user.email) {
          return await SellerModel.findByEmail(user.email, ['id', 'store_name', 'email']);
        }
      }
    } catch {
      return null;
    }
  }
  return null;
}

const buyerNotificationRouter = express.Router();
buyerNotificationRouter.get('/', async (req: any, res: any) => {
  try {
    const buyer = await resolveBuyer(req);
    if (!buyer?.id) return res.status(401).json({ error: 'Harus login.' });
    const notifications = await NotificationModel.listForRecipient('buyer', buyer.id, Number(req.query?.limit || 50));
    const unread_count = notifications.filter((n: any) => !n.is_read).length;
    return res.json({ notifications, unread_count });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});
buyerNotificationRouter.post('/:id/read', async (req: any, res: any) => {
  try {
    const buyer = await resolveBuyer(req);
    if (!buyer?.id) return res.status(401).json({ error: 'Harus login.' });
    await NotificationModel.markAsRead(req.params.id, 'buyer', buyer.id);
    return res.json({ success: true });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});
buyerNotificationRouter.post('/read-all', async (req: any, res: any) => {
  try {
    const buyer = await resolveBuyer(req);
    if (!buyer?.id) return res.status(401).json({ error: 'Harus login.' });
    await NotificationModel.markAllAsRead('buyer', buyer.id);
    return res.json({ success: true });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

const sellerNotificationRouter = express.Router();
sellerNotificationRouter.get('/', async (req: any, res: any) => {
  try {
    const seller = await resolveSeller(req);
    if (!seller?.id) return res.status(401).json({ error: 'Autentikasi seller diperlukan.' });
    const notifications = await NotificationModel.listForRecipient('seller', seller.id, Number(req.query?.limit || 50));
    const unread_count = notifications.filter((n: any) => !n.is_read).length;
    return res.json({ notifications, unread_count });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});
sellerNotificationRouter.post('/:id/read', async (req: any, res: any) => {
  try {
    const seller = await resolveSeller(req);
    if (!seller?.id) return res.status(401).json({ error: 'Autentikasi seller diperlukan.' });
    await NotificationModel.markAsRead(req.params.id, 'seller', seller.id);
    return res.json({ success: true });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});
sellerNotificationRouter.post('/read-all', async (req: any, res: any) => {
  try {
    const seller = await resolveSeller(req);
    if (!seller?.id) return res.status(401).json({ error: 'Autentikasi seller diperlukan.' });
    await NotificationModel.markAllAsRead('seller', seller.id);
    return res.json({ success: true });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

const sellerKycRouter = express.Router();
sellerKycRouter.get('/status', async (req: any, res: any) => {
  try {
    const seller = await resolveSeller(req);
    if (!seller?.id) return res.status(401).json({ error: 'Autentikasi seller diperlukan.' });
    const [sellerRow, latest] = await Promise.all([
      SellerModel.findById(seller.id, [
        'id',
        'store_name',
        'kyc_status',
        'is_verified_umkm',
        'verified_at',
        'is_suspended',
        'suspended_reason',
      ]),
      KycAuditModel.getLatestBySeller(seller.id),
    ]);
    return res.json({ seller: sellerRow, latest_submission: latest });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

sellerKycRouter.post(
  '/submit',
  upload.fields([
    { name: 'ktp_image', maxCount: 1 },
    { name: 'business_doc', maxCount: 1 },
    { name: 'store_photo', maxCount: 1 },
  ]),
  async (req: any, res: any) => {
    try {
      const seller = await resolveSeller(req);
      if (!seller?.id) return res.status(401).json({ error: 'Autentikasi seller diperlukan.' });

      const { owner_full_name, ktp_number_masked, nib_number } = req.body || {};
      const files = req.files || {};

      let ktpImageUrl = req.body?.ktp_image_url || null;
      let businessDocUrl = req.body?.business_doc_url || null;
      let storePhotoUrl = req.body?.store_photo_url || null;

      if (files.ktp_image?.[0]) {
        const f = files.ktp_image[0];
        ktpImageUrl = await uploadFile({
          bucket: 'kyc',
          filePath: `${seller.id}/ktp-${Date.now()}-${f.originalname.replace(/[^a-zA-Z0-9.-]/g, '_')}`,
          buffer: f.buffer,
          contentType: f.mimetype || 'image/jpeg',
          upsert: true,
        });
      }
      if (files.business_doc?.[0]) {
        const f = files.business_doc[0];
        businessDocUrl = await uploadFile({
          bucket: 'kyc',
          filePath: `${seller.id}/nib-${Date.now()}-${f.originalname.replace(/[^a-zA-Z0-9.-]/g, '_')}`,
          buffer: f.buffer,
          contentType: f.mimetype || 'application/pdf',
          upsert: true,
        });
      }
      if (files.store_photo?.[0]) {
        const f = files.store_photo[0];
        storePhotoUrl = await uploadFile({
          bucket: 'kyc',
          filePath: `${seller.id}/store-${Date.now()}-${f.originalname.replace(/[^a-zA-Z0-9.-]/g, '_')}`,
          buffer: f.buffer,
          contentType: f.mimetype || 'image/jpeg',
          upsert: true,
        });
      }

      const submission = await KycAuditModel.submitKyc({
        sellerId: seller.id,
        ownerFullName: owner_full_name,
        ktpNumberMasked: ktp_number_masked,
        ktpImageUrl,
        nibNumber: nib_number || null,
        businessDocUrl,
        storePhotoUrl,
      });

      return res.status(201).json({
        message: 'Pengajuan verifikasi KYC UMKM berhasil dikirim.',
        submission,
      });
    } catch (err: any) {
      return res.status(500).json({ error: err.message });
    }
  }
);

module.exports = {
  buyerNotificationRoutes: buyerNotificationRouter,
  sellerNotificationRoutes: sellerNotificationRouter,
  sellerKycRoutes: sellerKycRouter,
};

