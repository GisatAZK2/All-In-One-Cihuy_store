import { useState, useEffect } from 'react';
import { useParams, useLocation } from 'react-router-dom';
import { fetchProductsByCategory } from '../../utils/Produk/ListProdukKategoriUtils';

export const useCategoryProducts = () => {
  const { category_id } = useParams();
  const location = useLocation();
  const queryParams = new URLSearchParams(location.search);
  const categoryName = queryParams.get('categoryName')
    ? decodeURIComponent(queryParams.get('categoryName'))
    : 'Kategori';

  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    console.log('Category ID:', category_id, 'Category Name:', categoryName);
    fetchProductsByCategory(category_id, categoryName, setProducts, setLoading, setError);
  }, [category_id, categoryName]);

  return {
    products,
    loading,
    error,
    categoryName,
  };
};