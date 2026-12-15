const { z } = require('zod');

const uuidString = z.string().uuid('ID tidak valid');
const pinString = z
  .union([z.string(), z.number()])
  .transform((v) => String(v).trim())
  .refine((v) => /^\d{4,6}$/.test(v), 'PIN harus 4-6 digit angka');

const authSchemas = {
  registerBody: z.object({
    email: z.string().trim().email('Format email tidak valid'),
    username: z.string().trim().min(2).max(100).optional(),
    password: z.string().min(6, 'Kata sandi minimal 6 karakter'),
    pin: pinString.optional(),
  }).passthrough(),

  loginBody: z.object({
    email: z.string().trim().email('Format email tidak valid'),
    password: z.string().min(1, 'Kata sandi wajib diisi'),
    captchaToken: z.string().optional(),
  }).passthrough(),

  verifyOtpBody: z.object({
    email: z.string().trim().email('Format email tidak valid'),
    otp: z.string().trim().min(4).max(12),
    mode: z.string().optional(),
  }).passthrough(),

  changePinBody: z.object({
    old_pin: pinString.optional(),
    new_pin: pinString,
  }).passthrough(),

  resetPasswordBody: z.object({
    email: z.string().trim().email('Format email tidak valid'),
    newPassword: z.string().min(6, 'Kata sandi baru minimal 6 karakter'),
  }).passthrough(),
};

const orderSchemas = {
  checkoutBody: z.object({
    itemsToCheckout: z
      .array(
        z.object({
          productId: z.string().min(1),
          variantId: z.string().nullable().optional(),
          qty: z.coerce.number().int().positive().max(999).default(1),
          pickupMethod: z.string().optional(),
        }).passthrough()
      )
      .min(1, 'Minimal 1 item untuk checkout'),
    paymentMethod: z.enum(['cod', 'balance', 'digital', 'COD', 'BALANCE', 'DIGITAL']),
    pickupMethod: z.string().optional(),
    voucherCode: z.string().trim().max(64).optional().nullable(),
    useLoyaltyCoins: z.coerce.number().int().min(0).max(1000000).optional(),
    affiliateCode: z.string().trim().max(64).optional().nullable(),
    buyerLat: z.coerce.number().min(-90).max(90).optional().nullable(),
    buyerLng: z.coerce.number().min(-180).max(180).optional().nullable(),
  }).passthrough(),

  deliveryFeeBody: z.object({
    itemsToCheckout: z.array(z.any()).min(1, 'Tidak ada item untuk dihitung ongkir'),
    pickupMethod: z.string().optional(),
    buyerLat: z.coerce.number().min(-90).max(90).optional().nullable(),
    buyerLng: z.coerce.number().min(-180).max(180).optional().nullable(),
  }).passthrough(),

  sellerStatusBody: z.object({
    action: z.string().trim().min(1, 'Aksi status wajib diisi'),
    awb_number: z.string().trim().max(128).optional(),
    barcodeId: z.string().trim().max(128).optional(),
  }).passthrough(),

  verifyPodBody: z.object({
    qr_token: z.string().trim().max(256).optional(),
    delivery_proof_url: z.string().trim().max(1024).optional(),
    notes: z.string().trim().max(500).optional(),
  }).passthrough(),
};

const productSchemas = {
  sellerUploadBody: z.object({
    product_name: z.string().trim().min(2).max(255).optional(),
    productName: z.string().trim().min(2).max(255).optional(),
    category_id: z.string().trim().min(1, 'Kategori wajib dipilih'),
    product_price: z.coerce.number().min(0).optional(),
    productPrice: z.coerce.number().min(0).optional(),
    stock: z.coerce.number().int().min(0).optional(),
  }).passthrough().refine(
    (d) => Boolean((d.product_name || d.productName || '').trim()),
    { message: 'Nama produk wajib diisi', path: ['product_name'] }
  ),
};

const financeSchemas = {
  userWithdrawBody: z.object({
    user_id: uuidString,
    amount: z.coerce.number().positive('Jumlah penarikan harus lebih dari 0'),
    bank_code: z.string().trim().min(2).max(64),
    account_number: z.string().trim().min(4).max(64),
    pin: pinString,
    signature: z.string().min(16),
  }).passthrough(),

  sellerSignWithdrawBody: z.object({
    seller_id: uuidString,
    amount: z.coerce.number().positive('Jumlah penarikan harus lebih dari 0'),
    bank_code: z.string().trim().min(2).max(64),
    account_number: z.string().trim().min(4).max(64),
  }).passthrough(),

  sellerWithdrawBody: z.object({
    seller_id: uuidString,
    amount: z.coerce.number().positive('Jumlah penarikan harus lebih dari 0'),
    bank_code: z.string().trim().min(2).max(64),
    account_number: z.string().trim().min(4).max(64),
    pin: pinString,
    signature: z.string().min(16),
    timestamp: z.coerce.number(),
  }).passthrough(),
};

const disputeSchemas = {
  createDisputeBody: z.object({
    order_id: uuidString,
    reason_category: z.enum([
      'damaged_item',
      'wrong_item',
      'incomplete_order',
      'not_received',
      'other',
    ]),
    description: z.string().trim().min(10, 'Jelaskan kronologi komplain minimal 10 karakter').max(2000),
    evidence_urls: z.array(z.string().max(1024)).max(6).optional(),
  }),

  sellerRespondBody: z.object({
    decision: z.enum(['accept_full_refund', 'propose_partial_refund', 'reject_and_appeal']),
    seller_response: z.string().trim().min(5, 'Tanggapan seller wajib diisi').max(2000),
    proposed_refund_amount: z.coerce.number().min(0).optional(),
    seller_evidence_urls: z.array(z.string().max(1024)).max(6).optional(),
  }),

  messageBody: z.object({
    body: z.string().trim().min(1, 'Pesan tidak boleh kosong').max(2000),
    attachment_url: z.string().max(1024).optional().nullable(),
  }),
};

const growthSchemas = {
  voucherValidateBody: z.object({
    code: z.string().trim().min(2).max(64),
    subtotal: z.coerce.number().min(0),
    seller_id: z.string().optional().nullable(),
  }),

  voucherCreateBody: z.object({
    code: z.string().trim().min(3).max(64),
    title: z.string().trim().min(3).max(255),
    description: z.string().max(1000).optional(),
    discount_type: z.enum(['percentage', 'fixed']),
    discount_value: z.coerce.number().positive(),
    max_discount: z.coerce.number().min(0).optional().nullable(),
    min_purchase: z.coerce.number().min(0).default(0),
    quota_total: z.coerce.number().int().positive().default(100),
    per_user_limit: z.coerce.number().int().positive().default(1),
    start_time: z.string().min(1),
    end_time: z.string().min(1),
  }),

  deliveryQuoteBody: z.object({
    seller_id: uuidString,
    buyer_lat: z.coerce.number().min(-90).max(90),
    buyer_lng: z.coerce.number().min(-180).max(180),
    pickup_method: z.enum(['diantar', 'diambil']).default('diantar'),
  }),

  wishlistToggleBody: z.object({
    product_id: uuidString,
    variant_id: z.string().nullable().optional(),
  }),

  affiliateCreateBody: z.object({
    product_id: uuidString,
  }),
};

module.exports = {
  authSchemas,
  orderSchemas,
  productSchemas,
  financeSchemas,
  disputeSchemas,
  growthSchemas,
};
