import { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import {
  loadLocationFromStorage,
  saveLocationToStorage,
  requestLocationPermission,
  fetchProducts,
} from '../../utils/Produk/HasilProductShortUtils';

// Custom hook to manage HasilShort component state and logic
export const useHasilShort = () => {
  const location = useLocation();

  // State for sorting option, products, loading, and location
  const [selectedOption, setSelectedOption] = useState('Terdekat');
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [userLocation, setUserLocation] = useState(null);
  const [locationError, setLocationError] = useState(null);
  const [locationPermission, setLocationPermission] = useState('prompt');
  const [showSpinner, setShowSpinner] = useState(true);

  // Title map for section headings
  const titleMap = {
    Terdekat: 'PRODUK TERDEKAT',
    Terlaris: 'PRODUK TERLARIS',
    Terhemat: 'PRODUK TERHEMAT',
  };
  
  // Check geolocation permission and load location
  useEffect(() => {
    const checkPermissionAndLocation = async () => {
      try {
        const permissionStatus = await navigator.permissions.query({ name: 'geolocation' });
        setLocationPermission(permissionStatus.state);
        permissionStatus.onchange = () => {
          setLocationPermission(permissionStatus.state);
          if (permissionStatus.state !== 'granted') {
            setUserLocation(null);
            setLoading(false);
            localStorage.removeItem('userLocation');
          }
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
              console.error('Location error:', err);
              setLocationError('Gagal mendapatkan lokasi. Silakan aktifkan lokasi Anda.');
              setUserLocation(null);
              setLoading(false);
            },
            {
              enableHighAccuracy: true,
              timeout: 10000,
              maximumAge: 0,
            }
          );
        } else {
          setLoading(false);
        }
      } catch (err) {
        console.error('Error checking geolocation permission:', err);
        setLocationError('Gagal memeriksa izin lokasi. Silakan coba lagi.');
        setLoading(false);
      }
    };

    // Set sorting option from URL query
    const params = new URLSearchParams(location.search);
    const option = params.get('sort') || 'Terdekat';
    if (['Terdekat', 'Terlaris', 'Terhemat'].includes(option)) {
      setSelectedOption(option);
    } else {
      setSelectedOption('Terdekat');
    }

    checkPermissionAndLocation();

    // Show spinner for initial load
    setShowSpinner(true);
    const timer = setTimeout(() => {
      setShowSpinner(false);
    }, 1500);
    return () => clearTimeout(timer);
  }, [location.search]);

  
  // Fetch products based on selected option and user location
  useEffect(() => {
    if (!userLocation && selectedOption === 'Terdekat') return;
    fetchProducts(selectedOption, userLocation, setProducts, setLoading, setError);
  }, [userLocation, selectedOption]);

  return {
    selectedOption,
    products,
    loading,
    error,
    userLocation,
    locationError,
    locationPermission,
    showSpinner,
    titleMap,
    requestLocationPermission: () =>
      requestLocationPermission(setUserLocation, setLocationPermission, setLocationError, setLoading, saveLocationToStorage),
  };
};