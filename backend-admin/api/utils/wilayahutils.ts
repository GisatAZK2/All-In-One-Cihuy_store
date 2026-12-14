const express = require('express');
const wilayahController = require('../controllers/wilayahController');
const wilayahService = require('../services/wilayahService');

const router = express.Router();

router.get('/wilayah/provinsi', wilayahController.provinces);
router.get('/wilayah/kabupaten/:provinsiId', wilayahController.regencies);
router.get('/wilayah/kecamatan/:kabupatenId', wilayahController.districts);
router.get('/wilayah/kelurahan/:kecamatanId', wilayahController.villages);

module.exports = {
  router,
  ...wilayahService,
};
