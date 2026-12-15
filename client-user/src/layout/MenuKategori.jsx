import { useEffect, useState } from 'react';
import MenuKategoriUI, { initialCategories } from '../Ui/MenuKategori';
import { getAllCategories } from '../api/ProductGet';

export default function MenuKategori() {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    const loadCategories = async () => {
      try {
        const response = await getAllCategories();
        const loadedCategories = Array.isArray(response?.categories)
          ? response.categories
              .filter((category) => category?.id && category?.name)
              .map((category) => ({
                category_id: String(category.id),
                name: String(category.name),
                icon:
                  initialCategories.find(
                    (localCategory) =>
                      localCategory.name.toLowerCase() === String(category.name).toLowerCase()
                  )?.icon || '',
              }))
          : [];

        if (active) setCategories(loadedCategories.length ? loadedCategories : initialCategories);
      } catch {
        if (active) setCategories(initialCategories);
      } finally {
        if (active) setLoading(false);
      }
    };

    loadCategories();
    return () => {
      active = false;
    };
  }, []);

  return <MenuKategoriUI categories={categories} loading={loading} />;
}
