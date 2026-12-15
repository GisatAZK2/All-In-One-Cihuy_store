import { getProductsByCategory } from '../../api/ProductGet';

const parseImageUrls = (imageData) => {
  if (!imageData) return [];
  if (Array.isArray(imageData)) return imageData.filter(Boolean).map(String);
  if (typeof imageData === 'string') {
    try {
      const parsed = JSON.parse(imageData);
      return Array.isArray(parsed) ? parsed.filter(Boolean).map(String) : [String(imageData)];
    } catch {
      return [String(imageData)];
    }
  }
  return [];
};

const fetchProductsByCategory = async (category_id, categoryName, setProducts, setLoading, setError) => {
  try {
    if (!category_id) {
      throw new Error('ID kategori tidak valid');
    }
    const data = await getProductsByCategory(category_id);

    if (!data || !data.products || !Array.isArray(data.products)) {
      throw new Error('Data produk tidak valid');
    }

    const formattedProducts = data.products.map((product) => {
      const hasVariants = product.variants && product.variants.length > 0;
      const firstVariant = hasVariants ? product.variants[0] : null;

      return {
        id: String(product.id), // Ensure string
        name: String(product.product_name || 'Unnamed Product'), // Ensure string
        price: Number(firstVariant ? firstVariant.final_price : product.finalPrice || product.product_price || 0),
        originalPrice: Number(firstVariant ? firstVariant.original_price : product.product_price || 0),
        discountPercentage: Number(firstVariant ? (firstVariant.discountPercentage || 0) : (product.discountPercentage || 0)),
        image: parseImageUrls(firstVariant ? firstVariant.variant_image_url : product.product_image_url)[0] || undefined, // Ensure single string
        variants: (product.variants || []).map((variant) => ({
          id: String(variant.id), // Ensure string
          variant_name: String(variant.variant_name || 'Unnamed Variant'), // Ensure string
          name: String(variant.variant_name || 'Unnamed Variant'), // Map for ProductDesign
          variant_price: Number(variant.variant_price || 0),
          final_price: Number(variant.final_price || variant.variant_price || 0),
          original_price: Number(variant.original_price || variant.variant_price || 0),
          discountPercentage: Number(variant.discountPercentage || 0),
          applied_discount: Number(variant.applied_discount || 0),
          variant_image_url: parseImageUrls(variant.variant_image_url || product.product_image_url)[0] || undefined, // Ensure single string
          image: parseImageUrls(variant.variant_image_url || product.product_image_url)[0] || undefined, // Map for ProductDesign
          discount_details: variant.discount_details || {},
          discount_source: variant.discount_source || [],
          variant_stock: Number(variant.variant_stock || 0),
          stock: Number(variant.variant_stock || 0), // Map for ProductDesign
        })),
        stock: Number(firstVariant ? firstVariant.variant_stock : product.finalStock || product.stock || 0),
        distanceInKm: product.distanceInKm != null && Number.isFinite(Number(product.distanceInKm)) ? Number(product.distanceInKm) : null,
        seller: String(product.seller_name || product.seller || 'Toko Tidak Diketahui'),
        seller_name: String(product.seller_name || product.seller || 'Toko Tidak Diketahui'), // Map for ProductDesign
        rating: Number(product.avg_rating !== null ? parseFloat(product.avg_rating) : 0.0),
        avg_rating: Number(product.avg_rating !== null ? parseFloat(product.avg_rating) : 0.0), // Map for ProductDesign
        salesCount: Number(product.total_sold || product.terjual || 0),
        sold: Number(product.total_sold || product.terjual || 0), // Map for ProductDesign
        terjual: Number(product.total_sold || product.terjual || 0), // Map for ProductDesign
        product_image_url: parseImageUrls(product.product_image_url)[0] || undefined, // Map for ProductDesign
      };
    });

    console.log('Formatted products:', formattedProducts);
    setTimeout(() => {
      setProducts(formattedProducts);
      setLoading(false);
    }, 500);
  } catch (err) {
    setTimeout(() => {
      const errorMessage = err.message || 'Terjadi kesalahan yang tidak diketahui';
      setError(
        errorMessage.includes('404')
          ? `Kategori "${categoryName}" tidak ditemukan`
          : `Gagal memuat produk untuk kategori "${categoryName}": ${errorMessage}`
      );
      setLoading(false);
    }, 500);
  }
};

export { parseImageUrls, fetchProductsByCategory };