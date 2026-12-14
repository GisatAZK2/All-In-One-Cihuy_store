
import { useState } from 'react';
import { searchProduk } from '../../services/searchService';

export const useSearchHandlers = () => {
  const [searchResults, setSearchResults] = useState([]);
  const [loading, setLoading] = useState(false);

  const handleSearch = async (query) => {
    setLoading(true);
    const results = await searchProduk(query);
    setSearchResults(results);
    setLoading(false);
  };

  return {
    searchResults,
    loading,
    handleSearch,
  };
};
