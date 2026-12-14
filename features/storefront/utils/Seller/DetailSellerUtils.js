import { getDetailSeller, getSellerRatings, followSeller, unfollowSeller } from '../../api/SellerGet';

// Format seller data from API response
const formatSellerData = (sellerResponse, ratingsResponse) => {
  return {
    id: sellerResponse.seller.id,
    store_name: sellerResponse.seller.store_name || 'Unknown Store',
    store_image_url: sellerResponse.seller.store_image_url
      ? sellerResponse.seller.store_image_url.startsWith('/images')
        ? `/proxy${sellerResponse.seller.store_image_url}`
        : sellerResponse.seller.store_image_url
      : null,
    store_address: `${sellerResponse.seller.store_address}, ${sellerResponse.seller.kelurahan}, ${sellerResponse.seller.kecamatan}, ${sellerResponse.seller.kabupaten}, ${sellerResponse.seller.provinsi}`,
    name: sellerResponse.seller.name,
    phone: sellerResponse.seller.phone,
    created_at: new Date(sellerResponse.seller.created_at).toLocaleDateString('id-ID', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    }),
    rating: parseFloat(ratingsResponse.average_rating) || 0,
    followers: sellerResponse.total_followers || 0,
    latitude: sellerResponse.seller.latitude || 0,
    longitude: sellerResponse.seller.longitude || 0,
  };
};

// Format products from API response
const formatProducts = (products) => {
  return products.map((product) => ({
    id: product.id,
    productId: product.id,
    product_name: product.product_name || 'Unnamed Product',
    seller_name: product.seller_name || 'Unknown Seller',
    product_image_url: (() => {
      let images = product.product_image_url;
      if (typeof images === 'string') {
        try {
          images = JSON.parse(images);
        } catch {
          images = [images];
        }
      }
      return Array.isArray(images)
        ? images.filter(Boolean).map((url) => (url.startsWith('/images') ? `/proxy${url}` : url))
        : [images].filter(Boolean).map((url) => (url.startsWith('/images') ? `/proxy${url}` : url));
    })(),
    price: product.finalPrice || product.product_price || 0,
    stock: product.finalStock || product.stock || 0,
    discountPercentage: product.discountPercentage || 0,
    sold: product.terjual || 0,
    rating: product.avg_rating || 0,
    created_at: product.created_at || new Date().toISOString(),
    variants: product.variants.map((variant) => ({
      id: variant.id,
      name: variant.variant_name,
      price: variant.final_price || variant.variant_price,
      stock: variant.variant_stock,
      image: variant.variant_image_url
        ? variant.variant_image_url.startsWith('/images')
          ? `/proxy${variant.variant_image_url}`
          : variant.variant_image_url
        : null,
    })) || [],
  }));
};

// Format date string safely
const formatDate = (dateString) => {
  if (!dateString) return 'Tanggal tidak tersedia';
  const date = new Date(dateString);
  return isNaN(date.getTime())
    ? 'Tanggal tidak valid'
    : date.toLocaleDateString('id-ID', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
};

// Sort products based on sortBy parameter
const sortProducts = (products, sortBy) => {
  return [...products].sort((a, b) => {
    if (sortBy === 'terbaru') return new Date(b.created_at) - new Date(a.created_at);
    if (sortBy === 'terlaris') return (b.sold || 0) - (a.sold || 0);
    if (sortBy === 'harga-termurah') return a.price - b.price;
    if (sortBy === 'harga-termahal') return b.price - a.price;
    return 0; // Default: no sorting (or could be 'popular', depending on API)
  });
};

// Get follow status
const getFollowStatus = (isFollowing) => {
  return { isFollowed: isFollowing };
};

// Handle follow/unfollow action
const handleFollowToggle = async (
  id,
  sellerData,
  isFollowing,
  setIsFollowing,
  setSellerData,
  setLoadingFollow,
  setFollowError,
  setFollowSuccess,
  setProducts,
  setRatings,
  navigate
) => {
  const userSellerId = localStorage.getItem('seller_id');
  const token = localStorage.getItem('buyer_token') || localStorage.getItem('token');

  // Clear any existing alerts
  setFollowError(null);
  setFollowSuccess(null);

  // Validate token
  if (!token) {
    setFollowError('Silakan login untuk mengikuti toko ini.');
    navigate('/login');
    return;
  }

  // Validate own store
  if (userSellerId && userSellerId === id) {
    setFollowError('Anda tidak dapat mengikuti toko sendiri.');
    return;
  }

  // Validate seller ID
  if (!id || id.trim() === '') {
    setFollowError('ID seller tidak valid.');
    return;
  }

  // Log ID for debugging
  console.log('Attempting to follow/unfollow seller with ID:', id);

  setLoadingFollow(true);

  const prevFollowers = sellerData?.followers || 0;
  const prevIsFollowing = isFollowing;

  try {
    let response;
    if (isFollowing) {
      setSellerData((prev) => ({ ...prev, followers: prev.followers - 1 }));
      setIsFollowing(false);

      response = await unfollowSeller(id);
      if (
        (response && response.status >= 200 && response.status < 300) ||
        response.success ||
        response.status === 'success' ||
        response.message?.toLowerCase().includes('unfollow')
      ) {
        setFollowSuccess('Berhasil berhenti mengikuti seller.');
      } else {
        throw new Error(response.error || response.message || 'Gagal berhenti mengikuti seller.');
      }
    } else {
      setSellerData((prev) => ({ ...prev, followers: prev.followers + 1 }));
      setIsFollowing(true);

      response = await followSeller(id);
      if (
        (response && response.status >= 200 && response.status < 300) ||
        response.success ||
        response.status === 'success' ||
        response.message?.toLowerCase().includes('follow')
      ) {
        setFollowSuccess('Berhasil mengikuti seller.');
      } else {
        throw new Error(response.error || response.message || 'Gagal mengikuti seller.');
      }
    }

    // Refresh seller data after successful follow/unfollow
    try {
      const [sellerResponse, ratingsResponse] = await Promise.all([
        getDetailSeller(id),
        getSellerRatings(id),
      ]);

      const formattedSeller = formatSellerData(sellerResponse, ratingsResponse);
      const formattedProducts = formatProducts(sellerResponse.products);

      setIsFollowing(sellerResponse.is_followed || false);
      setSellerData(formattedSeller);
      setProducts(formattedProducts);
      setRatings(ratingsResponse);
    } catch (refreshErr) {
      console.error('Failed to refresh seller data:', refreshErr);
      setFollowError('Berhasil mengikuti/berhenti mengikuti, tetapi gagal memperbarui data toko.');
    }
  } catch (err) {
    console.error('Follow/Unfollow error:', err);
    setSellerData((prev) => ({ ...prev, followers: prevFollowers }));
    setIsFollowing(prevIsFollowing);

    const errorMessage = err.error?.message || err.message || 'Gagal memproses aksi follow/unfollow.';
    if (err.status === 401) {
      navigate('/login');
      setFollowError('Sesi Anda telah berakhir. Silakan login kembali.');
    } else if (err.status === 403) {
      setFollowError('Anda tidak memiliki izin untuk melakukan aksi ini.');
    } else if (err.status === 429) {
      setFollowError('Terlalu banyak permintaan. Silakan coba lagi nanti.');
    } else if (err.error?.code === '23505' || errorMessage.includes('already exists')) {
      setFollowError('Anda sudah mengikuti toko ini.');
      try {
        const [sellerResponse, ratingsResponse] = await Promise.all([
          getDetailSeller(id),
          getSellerRatings(id),
        ]);

        const formattedSeller = formatSellerData(sellerResponse, ratingsResponse);
        const formattedProducts = formatProducts(sellerResponse.products);

        setIsFollowing(sellerResponse.is_followed || false);
        setSellerData(formattedSeller);
        setProducts(formattedProducts);
        setRatings(ratingsResponse);
      } catch (refreshErr) {
        console.error('Failed to refresh seller data:', refreshErr);
      }
    } else {
      setFollowError(errorMessage);
    }
  } finally {
    setLoadingFollow(false);
  }
};

export { formatSellerData, formatProducts, formatDate, sortProducts, getFollowStatus, handleFollowToggle };