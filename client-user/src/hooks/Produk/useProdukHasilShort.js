import { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  loadLocationFromStorage,
  saveLocationToStorage,
  requestLocationPermission,
  fetchProducts,
} from '../../utils/Produk/HasilProductShortUtils';

// Custom hook to manage HasilShort component state and logic
export const useHasilShort = () => {
  const location = useLocation();
  const navigate = useNavigate();

  // State for sorting option, products, loading, and location
  const [selectedOption, setSelectedOption] = useState('Semua');
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [userLocation, setUserLocation] = useState(null);
  const [locationError, setLocationError] = useState(null);
  const [locationPermission, setLocationPermission] = useState('prompt');

  // Title map for section headings
  const titleMap = {
    Terdekat: 'Produk terdekat dengan promo pilihan',
    Promo: 'Produk Promo',
    Terlaris: 'Produk paling banyak diminati',
    Terhemat: 'Harga paling hemat',
    Semua: 'Semua Produk',
  };
  
  // Check geolocation once; changing product tabs should not re-request location.
  useEffect(() => {
    let active = true;
    const checkPermissionAndLocation = async () => {
      try {
        const permissionStatus = await navigator.permissions.query({ name: 'geolocation' });
        if (!active) return;
        setLocationPermission(permissionStatus.state);
        permissionStatus.onchange = () => {
          if (!active) return;
          setLocationPermission(permissionStatus.state);
          if (permissionStatus.state !== 'granted') {
            setUserLocation(null);
            localStorage.removeItem('userLocation');
            return;
          }

          if (!navigator.geolocation) return;
          navigator.geolocation.getCurrentPosition(
            (position) => {
              if (!active) return;
              const currentLocation = {
                lat: position.coords.latitude,
                lng: position.coords.longitude,
              };
              setUserLocation(currentLocation);
              saveLocationToStorage(currentLocation.lat, currentLocation.lng);
              setLocationError(null);
            },
            (err) => {
              if (!active) return;
              console.error('Location error:', err);
              setLocationError('Gagal mendapatkan lokasi. Silakan aktifkan lokasi Anda.');
            },
            { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
          );
        };

        const storedLocation = loadLocationFromStorage();
        if (storedLocation && permissionStatus.state === 'granted') {
          setUserLocation(storedLocation);
          setLocationError(null);
          setLoading(true);
          return;
        }

        if (permissionStatus.state === 'granted' && navigator.geolocation) {
          navigator.geolocation.getCurrentPosition(
            (position) => {
              if (!active) return;
              const location = {
                lat: position.coords.latitude,
                lng: position.coords.longitude,
              };
              setUserLocation(location);
              saveLocationToStorage(location.lat, location.lng);
              setLocationError(null);
              setLoading(true);
            },
            (err) => {
              if (!active) return;
              console.error('Location error:', err);
              setLocationError('Gagal mendapatkan lokasi. Silakan aktifkan lokasi Anda.');
              setUserLocation(null);
            },
            {
              enableHighAccuracy: true,
              timeout: 10000,
              maximumAge: 0,
            }
          );
        } else if (permissionStatus.state === 'granted') {
          setLocationError('Browser tidak mendukung geolokasi. Gunakan perangkat atau browser yang mendukung lokasi.');
        }
      } catch (err) {
        if (!active) return;
        console.error('Error checking geolocation permission:', err);
        setLocationError('Gagal memeriksa izin lokasi. Silakan coba lagi.');
      }
    };

    checkPermissionAndLocation();
    return () => {
      active = false;
    };
  }, []);

  // Keep the selected tab in sync with the shareable URL.
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const option = params.get('sort') || 'Semua';
    if (['Terdekat', 'Promo', 'Terlaris', 'Terhemat', 'Semua'].includes(option)) {
      setSelectedOption(option);
    } else {
      setSelectedOption('Semua');
    }
  }, [location.search]);

  // Fetch products based on selected option and user location
  useEffect(() => {
    if (!userLocation && selectedOption === 'Terdekat') return;
    let active = true;
    fetchProducts(
      selectedOption,
      userLocation,
      (nextProducts) => active && setProducts(nextProducts),
      (nextLoading) => active && setLoading(nextLoading),
      (nextError) => active && setError(nextError)
    );
    return () => {
      active = false;
    };
  }, [userLocation, selectedOption]);

  useEffect(() => {
    if (!userLocation && selectedOption === 'Terdekat' && (locationPermission !== 'granted' || locationError)) {
      setLoading(false);
    }
  }, [locationError, locationPermission, selectedOption, userLocation]);

  return {
    selectedOption,
    products,
    loading,
    error,
    userLocation,
    locationError,
    locationPermission,
    titleMap,
    selectOption: (option) => {
      const params = new URLSearchParams(location.search);
      params.set('sort', option);
      navigate(`${location.pathname}?${params.toString()}`, { replace: false });
    },
    requestLocationPermission: () =>
      requestLocationPermission(setUserLocation, setLocationPermission, setLocationError, setLoading, saveLocationToStorage),
  };
};
