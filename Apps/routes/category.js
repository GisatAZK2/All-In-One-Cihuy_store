const express = require('express');
const path = require('path');
const multer = require('multer');
const categoryController = require('../controllers/categoryController');

const router = express.Router();
const upload = multer({ dest: path.resolve(__dirname, '..', 'uploads', 'tmp') });

router.post('/create', upload.single('image'), categoryController.create);
router.get('/all', categoryController.findAll);
router.delete('/:id', categoryController.remove);
router.get('/:id', categoryController.findById);

module.exports = router;
