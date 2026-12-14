const wilayahService = require('../services/wilayahService');

async function provinces(_req, res) {
  try {
    return res.json(await wilayahService.getProvinces());
  } catch (err) {
    return res.status(500).json({ message: '❌ Gagal ambil data provinsi', error: err.message });
  }
}

async function regencies(req, res) {
  try {
    return res.json(await wilayahService.getRegencies(req.params.provinsiId));
  } catch (err) {
    return res.status(500).json({ message: '❌ Gagal ambil data kabupaten', error: err.message });
  }
}

async function districts(req, res) {
  try {
    return res.json(await wilayahService.getDistricts(req.params.kabupatenId));
  } catch (err) {
    return res.status(500).json({ message: '❌ Gagal ambil data kecamatan', error: err.message });
  }
}

async function villages(req, res) {
  try {
    return res.json(await wilayahService.getVillages(req.params.kecamatanId));
  } catch (err) {
    return res.status(500).json({ message: '❌ Gagal ambil data kelurahan', error: err.message });
  }
}

module.exports = { districts, provinces, regencies, villages };
