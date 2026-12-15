const express = require('express');
const multer = require('multer');
const disputeController = require('../controllers/disputeController');
const { validateRequest } = require('../middleware/validate');
const { disputeSchemas } = require('../validators/schemas');

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 4 },
});

const buyerRouter = express.Router();
buyerRouter.get('/', disputeController.listMyDisputes);
buyerRouter.post(
  '/',
  upload.array('evidence', 4),
  validateRequest({ body: disputeSchemas.createDisputeBody }),
  disputeController.createDispute
);
buyerRouter.get('/:id', disputeController.getBuyerDisputeDetail);
buyerRouter.post(
  '/:id/messages',
  validateRequest({ body: disputeSchemas.messageBody }),
  disputeController.sendBuyerMessage
);

const sellerRouter = express.Router();
sellerRouter.get('/', disputeController.listSellerDisputes);
sellerRouter.get('/:id', disputeController.getSellerDisputeDetail);
sellerRouter.post(
  '/:id/respond',
  validateRequest({ body: disputeSchemas.sellerRespondBody }),
  disputeController.respondSellerDispute
);
sellerRouter.post(
  '/:id/messages',
  validateRequest({ body: disputeSchemas.messageBody }),
  disputeController.sendSellerMessage
);

module.exports = {
  buyerDisputeRoutes: buyerRouter,
  sellerDisputeRoutes: sellerRouter,
};

