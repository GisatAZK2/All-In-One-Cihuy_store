const express = require('express');
const apicache = require('apicache');
const stickerController = require('../controllers/stickerController');

const router = express.Router();
const cache = apicache.middleware;

router.get('/all', cache('1 minute'), stickerController.findAll);
router.get('/:id', cache('1 minute'), stickerController.findById);
router.post('/', stickerController.create);
router.put('/:id', stickerController.update);
router.delete('/:id', stickerController.remove);

module.exports = router;
