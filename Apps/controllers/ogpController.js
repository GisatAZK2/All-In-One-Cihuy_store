const ProductModel = require('../models/ProductModel');

async function getProductShareMeta(req, res) {
  const { id } = req.params;
  try {
    const product = await ProductModel.findById(id);
    if (!product) return res.status(404).send('<h1>❌ Produk tidak ditemukan</h1>');

    const ua = (req.headers['user-agent'] || '').toLowerCase();
    const isBot = [
      'whatsapp', 'facebook', 'discord', 'twitterbot', 'linkedin',
      'telegram', 'slack', 'pinterest', 'instagram', 'googlebot', 'bingbot',
    ].some((agent) => ua.includes(agent));

    const baseFrontend = (process.env.FRONTEND_URL || 'https://cihuy.sytes.net').split(',')[0].replace(/\/$/, '');
    const frontendUrl = `${baseFrontend}/detail/produk/${encodeURIComponent(product.product_name)}/${id}`;

    let ogImage = 'https://hihfiptclwrwuklojdec.supabase.co/storage/v1/object/public/store-photos/BG-Logo-Aplikasi.png';
    if (Array.isArray(product.product_image_url) && product.product_image_url.length > 0) {
      ogImage = product.product_image_url[0];
    } else if (typeof product.product_image_url === 'string' && product.product_image_url) {
      try {
        const parsed = JSON.parse(product.product_image_url);
        ogImage = Array.isArray(parsed) && parsed.length > 0 ? parsed[0] : product.product_image_url;
      } catch {
        ogImage = product.product_image_url;
      }
    }

    const sellerName = product.seller?.name || product.seller_name || 'Penjual';
    const pageTitle = `CIHUY STORE - ${product.product_name} oleh ${sellerName}`;
    const description = product.product_description || 'Produk terbaik dari Cihuy Store';

    if (!isBot) {
      return res.redirect(frontendUrl);
    }

    const jsonLD = {
      '@context': 'https://schema.org/',
      '@type': 'Product',
      name: product.product_name,
      description,
      image: ogImage,
      sku: id,
      brand: { '@type': 'Brand', name: 'CIHUY STORE' },
      offers: {
        '@type': 'Offer',
        url: frontendUrl,
        priceCurrency: 'IDR',
        price: product.product_price || '10000',
        availability: 'https://schema.org/InStock',
        itemCondition: 'https://schema.org/NewCondition',
      },
      seller: { '@type': 'Organization', name: sellerName || 'CIHUY SELLER' },
    };

    return res.send(`<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="utf-8">
  <title>${pageTitle}</title>
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <meta name="description" content="${description}" />
  <meta name="robots" content="index, follow" />
  <meta name="author" content="CIHUY STORE" />
  <link rel="canonical" href="${frontendUrl}" />
  <meta property="og:title" content="${pageTitle}" />
  <meta property="og:description" content="${description}" />
  <meta property="og:image" content="${ogImage}" />
  <meta property="og:url" content="${frontendUrl}" />
  <meta property="og:type" content="product" />
  <meta property="og:site_name" content="CIHUY STORE" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="${pageTitle}" />
  <meta name="twitter:description" content="${description}" />
  <meta name="twitter:image" content="${ogImage}" />
  <script type="application/ld+json">${JSON.stringify(jsonLD)}</script>
</head>
<body>
  <h1>${pageTitle}</h1>
  <p>${description}</p>
  <img src="${ogImage}" alt="${product.product_name}" style="max-width:400px" />
</body>
</html>`);
  } catch (err) {
    console.error(err);
    return res.status(500).send('<h1>Terjadi kesalahan server</h1>');
  }
}

module.exports = { getProductShareMeta };
