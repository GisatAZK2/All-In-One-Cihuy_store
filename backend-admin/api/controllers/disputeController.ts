const jwt = require('jsonwebtoken');
const DisputeModel = require('../models/DisputeModel');
const SellerModel = require('../models/SellerModel');
const UserModel = require('../models/UserModel');
const { uploadFile } = require('../services/storageService');
const { parseSellerCookie, parseUserCookie } = require('../utils/sessionHelper');

async function resolveBuyerUser(req: any) {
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

async function resolveSellerPrincipal(req: any) {
  if (req.resolvedSellerInfo?.id) return { id: req.resolvedSellerInfo.id };
  const sellerCookie = parseSellerCookie(req);
  if (sellerCookie?.id) return { id: sellerCookie.id };

  const auth = req.headers.authorization || '';
  if (auth.startsWith('Bearer ')) {
    try {
      const decoded: any = jwt.verify(auth.slice(7), process.env.JWT_SECRET);
      if (decoded?.id) {
        const user = await UserModel.findById(decoded.id, ['id', 'email', 'verified']);
        if (user?.verified && user.email) {
          const seller = await SellerModel.findByEmail(user.email, ['id', 'store_name']);
          if (seller?.id) return seller;
        }
      }
    } catch {
      return null;
    }
  }
  return null;
}

async function listMyDisputes(req: any, res: any) {
  try {
    const buyer = await resolveBuyerUser(req);
    if (!buyer?.id) return res.status(401).json({ error: 'Harus login terlebih dahulu.' });
    const disputes = await DisputeModel.listByBuyer(buyer.id);
    return res.json({ disputes });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
}

async function createDispute(req: any, res: any) {
  try {
    const buyer = await resolveBuyerUser(req);
    if (!buyer?.id) return res.status(401).json({ error: 'Harus login terlebih dahulu.' });

    const { order_id, reason_category, description } = req.body;
    let evidenceUrls = Array.isArray(req.body?.evidence_urls) ? [...req.body.evidence_urls] : [];

    if (req.files && Array.isArray(req.files) && req.files.length) {
      for (const file of req.files) {
        const url = await uploadFile({
          bucket: 'disputes',
          filePath: `${order_id}/${Date.now()}-${file.originalname.replace(/[^a-zA-Z0-9.-]/g, '_')}`,
          buffer: file.buffer,
          contentType: file.mimetype || 'image/jpeg',
          upsert: false,
        });
        evidenceUrls.push(url);
      }
    }

    const dispute = await DisputeModel.createDispute({
      orderId: order_id,
      buyerId: buyer.id,
      reasonCategory: reason_category,
      description,
      evidenceUrls,
    });
    return res.status(201).json({ message: 'Dispute berhasil diajukan & dana escrow dibekukan.', dispute });
  } catch (err: any) {
    return res.status(err.status || 500).json({ error: err.message });
  }
}

async function getBuyerDisputeDetail(req: any, res: any) {
  try {
    const buyer = await resolveBuyerUser(req);
    if (!buyer?.id) return res.status(401).json({ error: 'Harus login terlebih dahulu.' });
    const dispute = await DisputeModel.findById(req.params.id);
    if (!dispute) return res.status(404).json({ error: 'Dispute tidak ditemukan.' });
    if (String(dispute.buyer_id) !== String(buyer.id)) {
      return res.status(403).json({ error: 'Akses ditolak.' });
    }
    return res.json({ dispute });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
}

async function sendBuyerMessage(req: any, res: any) {
  try {
    const buyer = await resolveBuyerUser(req);
    if (!buyer?.id) return res.status(401).json({ error: 'Harus login terlebih dahulu.' });
    const dispute = await DisputeModel.findById(req.params.id);
    if (!dispute) return res.status(404).json({ error: 'Dispute tidak ditemukan.' });
    if (String(dispute.buyer_id) !== String(buyer.id)) {
      return res.status(403).json({ error: 'Akses ditolak.' });
    }
    const msg = await DisputeModel.addMessage({
      disputeId: dispute.id,
      senderRole: 'buyer',
      senderId: buyer.id,
      body: req.body.body,
      attachmentUrl: req.body.attachment_url || null,
    });
    return res.status(201).json({ message: msg });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
}

async function listSellerDisputes(req: any, res: any) {
  try {
    const seller = await resolveSellerPrincipal(req);
    if (!seller?.id) return res.status(401).json({ error: 'Autentikasi seller diperlukan.' });
    const disputes = await DisputeModel.listBySeller(seller.id);
    return res.json({ disputes });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
}

async function getSellerDisputeDetail(req: any, res: any) {
  try {
    const seller = await resolveSellerPrincipal(req);
    if (!seller?.id) return res.status(401).json({ error: 'Autentikasi seller diperlukan.' });
    const dispute = await DisputeModel.findById(req.params.id);
    if (!dispute) return res.status(404).json({ error: 'Dispute tidak ditemukan.' });
    if (String(dispute.seller_id) !== String(seller.id)) {
      return res.status(403).json({ error: 'Akses ditolak.' });
    }
    return res.json({ dispute });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
}

async function respondSellerDispute(req: any, res: any) {
  try {
    const seller = await resolveSellerPrincipal(req);
    if (!seller?.id) return res.status(401).json({ error: 'Autentikasi seller diperlukan.' });
    const { decision, seller_response, proposed_refund_amount, seller_evidence_urls } = req.body;
    const dispute = await DisputeModel.sellerRespond({
      disputeId: req.params.id,
      sellerId: seller.id,
      decision,
      sellerResponse: seller_response,
      proposedRefundAmount: proposed_refund_amount,
      sellerEvidenceUrls: Array.isArray(seller_evidence_urls) ? seller_evidence_urls : [],
    });
    return res.json({ message: 'Tanggapan dispute berhasil disimpan.', dispute });
  } catch (err: any) {
    return res.status(err.status || 500).json({ error: err.message });
  }
}

async function sendSellerMessage(req: any, res: any) {
  try {
    const seller = await resolveSellerPrincipal(req);
    if (!seller?.id) return res.status(401).json({ error: 'Autentikasi seller diperlukan.' });
    const dispute = await DisputeModel.findById(req.params.id);
    if (!dispute) return res.status(404).json({ error: 'Dispute tidak ditemukan.' });
    if (String(dispute.seller_id) !== String(seller.id)) {
      return res.status(403).json({ error: 'Akses ditolak.' });
    }
    const msg = await DisputeModel.addMessage({
      disputeId: dispute.id,
      senderRole: 'seller',
      senderId: seller.id,
      body: req.body.body,
      attachmentUrl: req.body.attachment_url || null,
    });
    return res.status(201).json({ message: msg });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
}

module.exports = {
  createDispute,
  getBuyerDisputeDetail,
  getSellerDisputeDetail,
  listMyDisputes,
  listSellerDisputes,
  respondSellerDispute,
  sendBuyerMessage,
  sendSellerMessage,
};

