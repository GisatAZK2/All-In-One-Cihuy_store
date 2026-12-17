const express = require('express');
const multer = require('multer');
const categoryController = require('../controllers/categoryController');

const router = express.Router();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024 } });

router.post('/create', upload.single('image'), categoryController.create);
router.get('/all', categoryController.findAll);
router.delete('/:id', categoryController.remove);
router.get('/:id', categoryController.findById);

module.exports = router;
