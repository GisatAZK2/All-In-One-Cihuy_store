const fs = require('fs/promises');
const path = require('path');
const CategoryModel = require('../models/CategoryModel');
const { uploadFile } = require('../services/storageService');

async function create(req, res) {
  const { name, description } = req.body;
  if (!name) return res.status(400).json({ message: '❌ Nama kategori wajib diisi' });

  try {
    let imageUrl = null;
    if (req.file) {
      const fileExt = path.extname(req.file.originalname);
      const fileName = `${Date.now()}${fileExt}`;
      const filePath = `categories/${fileName}`;
      const fileBuffer = await fs.readFile(req.file.path);
      imageUrl = await uploadFile({
        bucket: 'category-images',
        filePath,
        buffer: fileBuffer,
        contentType: req.file.mimetype,
        upsert: true,
      });
    }

    const category = await CategoryModel.create({ name, description, image_url: imageUrl });
    return res.status(201).json({ message: '✅ Kategori berhasil ditambahkan', category });
  } catch (error) {
    return res.status(500).json({ message: '❌ Gagal menambahkan kategori', error: error.message });
  } finally {
    if (req.file?.path) await fs.unlink(req.file.path).catch(() => {});
  }
}

async function findAll(_req, res) {
  try {
    const categories = await CategoryModel.findAll();
    return res.status(200).json({ message: `✅ Ditemukan ${categories.length} kategori`, categories });
  } catch (error) {
    return res.status(500).json({ message: '❌ Gagal mengambil kategori', error: error.message });
  }
}

async function findById(req, res) {
  try {
    const category = await CategoryModel.findById(req.params.id);
    if (!category) return res.status(404).json({ message: '❌ Kategori tidak ditemukan' });
    return res.status(200).json({ message: '✅ Kategori ditemukan', category });
  } catch (error) {
    return res.status(500).json({ message: '❌ Gagal mengambil kategori', error: error.message });
  }
}

async function remove(req, res) {
  try {
    await CategoryModel.deleteById(req.params.id);
    return res.status(200).json({ message: '✅ Kategori berhasil dihapus' });
  } catch (error) {
    return res.status(500).json({ message: '❌ Gagal menghapus kategori', error: error.message });
  }
}

module.exports = { create, findAll, findById, remove };
