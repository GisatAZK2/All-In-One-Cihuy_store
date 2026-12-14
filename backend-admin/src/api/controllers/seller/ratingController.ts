const RatingModel = require('../../models/RatingModel');
const { parseSellerCookie } = require('../../utils/sessionHelper');

async function replyToRating(req, res) {
  try {
    const sellerInfo = parseSellerCookie(req);
    if (!sellerInfo?.id) return res.status(401).json({ message: '❌ Harus login sebagai seller.' });

    const ratingId = req.params.id;
    const { replyText } = req.body;
    if (!replyText || replyText.trim() === '') {
      return res.status(400).json({ message: '⚠️ Balasan tidak boleh kosong.' });
    }

    const rating = await RatingModel.findRatingForSellerReply(ratingId, sellerInfo.id);
    if (!rating) {
      return res.status(403).json({ message: '⚠️ Rating tidak ditemukan atau bukan milik Anda.' });
    }

    const existingReply = await RatingModel.findReplyByRatingId(ratingId);
    if (existingReply) return res.status(400).json({ message: '⚠️ Rating ini sudah dibalas.' });

    const reply = await RatingModel.createReply({
      rating_id: ratingId,
      seller_id: sellerInfo.id,
      reply_text: replyText,
    });
    return res.status(200).json({ message: '✅ Balasan berhasil ditambahkan.', reply });
  } catch (err) {
    return res.status(500).json({ message: '❌ Server error', error: err.message });
  }
}

async function listSellerRatings(req, res) {
  try {
    const sellerInfo = parseSellerCookie(req);
    if (!sellerInfo?.id) return res.status(401).json({ message: '❌ Harus login sebagai seller.' });

    const ratings = await RatingModel.findSellerPortalRatings(sellerInfo.id);
    return res.status(200).json({ message: `✅ ${ratings.length} rating ditemukan`, ratings });
  } catch (err) {
    return res.status(500).json({ message: '❌ Server error', error: err.message });
  }
}

async function getSellerRatingById(req, res) {
  try {
    const sellerInfo = parseSellerCookie(req);
    if (!sellerInfo?.id) return res.status(401).json({ message: '❌ Harus login sebagai seller.' });

    const rating = await RatingModel.findRatingForSellerReply(req.params.id, sellerInfo.id);
    if (!rating) return res.status(404).json({ message: '⚠️ Rating tidak ditemukan.' });
    return res.status(200).json({ message: '✅ Rating ditemukan', rating });
  } catch (err) {
    return res.status(500).json({ message: '❌ Server error', error: err.message });
  }
}

module.exports = { getSellerRatingById, listSellerRatings, replyToRating };
