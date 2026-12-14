
import { useState } from 'react';

export const useHeader = () => {
  const [menuOpen, setMenuOpen] = useState(false);
  const [query, setQuery] = useState("");

  const toggleMenu = () => setMenuOpen((prev) => !prev);
  const handleChange = (e) => setQuery(e.target.value);

  return {
    menuOpen,
    toggleMenu,
    query,
    handleChange,
  };
};
