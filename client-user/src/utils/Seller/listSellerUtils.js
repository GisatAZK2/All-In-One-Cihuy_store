const formatSellers = (sellerResponses) => {
  return sellerResponses
    .map(({ seller, total_followers, average_rating, total_sold, products }) => ({
      id: seller.id,
      store_name: seller.store_name || seller.name || 'Unknown Seller',
      store_image_url: seller.store_image_url || 'https://via.placeholder.com/150?text=No+Image',
      store_address: `${seller.kelurahan || ''}, ${seller.kabupaten || ''}, ${seller.provinsi || ''}`.replace(/^(, )+|(, )+$/g, '').trim() || 'Unknown Location',
      is_official: seller.is_official || false,
      average_rating: parseFloat(average_rating) || 0,
      total_sold: total_sold || 0,
      total_followers: total_followers || 0,
      is_delivery_available: seller.is_delivery_available || false,
      distanceInKm: seller.distanceInKm || null,
      created_at: seller.created_at || new Date().toISOString(),
    }))
    .sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
};

export { formatSellers };