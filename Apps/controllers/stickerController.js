const StickerModel = require('../models/StickerModel');

async function findAll(_req, res) {
  try {
    const data = await StickerModel.findAll();
    return res.json(data);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}

async function findById(req, res) {
  try {
    const data = await StickerModel.findById(req.params.id);
    if (!data) return res.status(404).json({ error: 'Sticker not found' });
    return res.json(data);
  } catch (err) {
    return res.status(404).json({ error: 'Sticker not found' });
  }
}

async function create(req, res) {
  try {
    const { name, image_url } = req.body;
    const data = await StickerModel.create({ name, image_url });
    return res.status(201).json(data);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}

async function update(req, res) {
  try {
    const { name, image_url } = req.body;
    const data = await StickerModel.updateById(req.params.id, { name, image_url });
    if (!data) return res.status(404).json({ error: 'Sticker not found' });
    return res.json(data);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}

async function remove(req, res) {
  try {
    const data = await StickerModel.deleteById(req.params.id);
    return res.json({ message: 'Sticker deleted', data });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}

module.exports = { create, findAll, findById, remove, update };
