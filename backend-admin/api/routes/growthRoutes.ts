const express = require('express');
const growthController = require('../controllers/growthController');
const { validateRequest } = require('../middleware/validate');
const { growthSchemas } = require('../validators/schemas');

const publicGrowthRouter = express.Router();
publicGrowthRouter.get('/stores/nearby', growthController.getNearbyStores);
publicGrowthRouter.post(
  '/delivery/quote',
  validateRequest({ body: growthSchemas.deliveryQuoteBody }),
  growthController.getDeliveryQuote
);
publicGrowthRouter.get('/vouchers', growthController.listPublicVouchers);
publicGrowthRouter.post(
  '/vouchers/validate',
  validateRequest({ body: growthSchemas.voucherValidateBody }),
  growthController.validateVoucher
);
publicGrowthRouter.get('/loyalty', growthController.getMyLoyalty);
publicGrowthRouter.get('/wishlist', growthController.getMyWishlist);
publicGrowthRouter.post(
  '/wishlist/toggle',
  validateRequest({ body: growthSchemas.wishlistToggleBody }),
  growthController.toggleWishlist
);
publicGrowthRouter.get('/affiliate', growthController.getMyAffiliateStats);
publicGrowthRouter.post(
  '/affiliate/links',
  validateRequest({ body: growthSchemas.affiliateCreateBody }),
  growthController.createAffiliateLink
);
publicGrowthRouter.post('/affiliate/track/:code', growthController.trackAffiliateClick);

const sellerVoucherRouter = express.Router();
sellerVoucherRouter.get('/', growthController.listSellerVouchers);
sellerVoucherRouter.post(
  '/',
  validateRequest({ body: growthSchemas.voucherCreateBody }),
  growthController.createSellerVoucher
);
sellerVoucherRouter.delete('/:id', growthController.deleteSellerVoucher);

module.exports = {
  publicGrowthRoutes: publicGrowthRouter,
  sellerVoucherRoutes: sellerVoucherRouter,
};

