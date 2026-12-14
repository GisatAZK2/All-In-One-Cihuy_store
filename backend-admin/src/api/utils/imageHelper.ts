const sharp = require('sharp');

async function convertToWebp(buffer, quality = 80) {
  return sharp(buffer).webp({ quality, effort: 6 }).toBuffer();
}

module.exports = { convertToWebp };
