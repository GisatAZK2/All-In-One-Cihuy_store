const express = require('express');
const promoteController = require('../../controllers/seller/promoteController');

const router = express.Router();

// Store Discounts
router.post('/store-discount/create', promoteController.createStoreDiscount);
router.get('/store-discount/available-products', promoteController.getAvailableStoreDiscountProducts);
router.get('/store-discount/all', promoteController.getAllStoreDiscounts);
router.get('/store-discount/:id', promoteController.getStoreDiscountById);
router.post('/store-discount/duplicate/:id', promoteController.duplicateStoreDiscount);
router.put('/store-discount/edit/:id', promoteController.editStoreDiscount);
router.delete('/store-discount/:id', promoteController.deleteStoreDiscount);

// Flash Sales
router.post('/flash-sale/register', promoteController.requireSeller, promoteController.registerFlashSale);
router.get('/flash-sale/date-list', promoteController.getFlashSaleDateList);
router.get('/flash-sale/list', promoteController.requireSeller, promoteController.getSellerFlashSalesList);
router.get('/flash-sale/:id', promoteController.requireSeller, promoteController.getFlashSaleDetail);
router.get('/flash-sale/:id/products/available', promoteController.requireSeller, promoteController.getFlashSaleAvailableProducts);
router.put('/flash-sale/:id/products', promoteController.requireSeller, promoteController.updateFlashSaleProducts);
router.delete('/flash-sale/:id', promoteController.requireSeller, promoteController.deleteFlashSaleProducts);

// Events
router.post('/event/register', promoteController.registerEventProducts);
router.get('/events/seller', promoteController.getSellerEvents);
router.put('/event/:eventId/products', promoteController.updateEventProducts);
router.get('/event/:eventId/available-products', promoteController.getAvailableEventProducts);
router.delete('/event/:eventId/product/:productId', promoteController.deleteEventProduct);
router.get('/event/:eventId', promoteController.getEventDetailForSeller);

module.exports = router;
