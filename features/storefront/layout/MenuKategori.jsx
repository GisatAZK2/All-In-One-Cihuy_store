import React, { useState } from 'react';
import MenuKategoriUI from '../Ui/MenuKategori';

// Function to sanitize name for URL
const sanitizeName = (name) => {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
};

const MenuKategori = ({ categories, loading }) => {
  const [imageErrors, setImageErrors] = useState({});
  const [hoveredItem, setHoveredItem] = useState(null);

  const handleCategoryClick = (categoryId, categoryName) => {
    const sanitizedName = sanitizeName(categoryName);
    window.location.href = `/kategori/${sanitizedName}/${categoryId}?categoryName=${encodeURIComponent(categoryName)}`;
  };

  const handleImageError = (categoryName) => {
    setImageErrors((prev) => ({ ...prev, [categoryName]: true }));
  };

  return (
    <MenuKategoriUI
      categories={categories ? categories.map(category => ({
        ...category,
        icon: imageErrors[category.name] ? 'https://via.placeholder.com/80' : category.icon
      })) : undefined}
      loading={loading}
      onCategoryClick={handleCategoryClick}
      onImageError={handleImageError}
      hoveredItem={hoveredItem}
      setHoveredItem={setHoveredItem}
    />
  );
};

export default React.memo(MenuKategori);