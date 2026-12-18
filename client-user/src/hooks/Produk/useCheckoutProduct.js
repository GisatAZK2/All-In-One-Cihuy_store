import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { retryWithBackoff, withTimeout, formatProduct } from '../../utils/Produk/ProdukCheckoutUtils';
import { getProductById } from '../../api/ProductGet';
import { getUser, updateUser } from '../../api/AuthGet';
import { getDeliveryFee, checkout } from '../../api/CheckOutGet';
import { getProvinces, getRegencies, getDistricts, getVillages } from '../../api/WilayahGet';

const normalizeRegionName = (value) => String(value || '').normalize('NFKC').trim().replace(/\s+/g, ' ').toLocaleLowerCase('id-ID');

const useCheckout = () => {
  const { randomCode, productName, productId } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { itemsToCheckout = [] } = location.state || {};
  const [products, setProducts] = useState([]);
  const [quantities, setQuantities] = useState({});
  const [address, setAddress] = useState({
    nama_penerima: '',
    no_telepon: '',
    alamat_lengkap: '',
    kode_pos: '',
    provinsi_id: '',
    kota_id: '',
    kecamatan_id: '',
    kelurahan_id: '',
  });
  const [pickupMethod, setPickupMethod] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('');
  const [selectedPaymentChannel, setSelectedPaymentChannel] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(false);
  const [paymentInstructions, setPaymentInstructions] = useState([]);
  const [userHasAddress, setUserHasAddress] = useState(false);
  const [isAddressLoading, setIsAddressLoading] = useState(false);
  const [userId, setUserId] = useState(null);
  const [deliveryFeeData, setDeliveryFeeData] = useState(null);
  const [pickupMethods, setPickupMethods] = useState({});
  const [showCaptcha, setShowCaptcha] = useState(false);
  const [captchaToken, setCaptchaToken] = useState(null);
  const [provinces, setProvinces] = useState([]);
  const [regencies, setRegencies] = useState([]);
  const [districts, setDistricts] = useState([]);
  const [villages, setVillages] = useState([]);
  const [voucherCode, setVoucherCode] = useState('');
  const [voucherDiscount, setVoucherDiscount] = useState(0);
  const [voucherStatus, setVoucherStatus] = useState('');
  const [loyaltyWallet, setLoyaltyWallet] = useState({ coins_balance: 0, tier: 'Bronze' });
  const [useLoyaltyCoins, setUseLoyaltyCoins] = useState(false);
  const productCache = useMemo(() => new Map(), []);
  const debounceTimer = useRef(null);
  const addressLoadedForUser = useRef(null);

  const invalidateBuyerSession = useCallback(() => {
    for (const key of ['isLoggedIn', 'userId', 'buyer_token', 'username', 'avatar', 'isGoogleOtp']) {
      localStorage.removeItem(key);
    }
    if (!localStorage.getItem('seller_token')) localStorage.removeItem('token');
    document.cookie = 'buyer_info=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/';
    document.cookie = 'user_info=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/';
    window.dispatchEvent(new Event('buyer-auth-change'));
    fetch('/auth/logout', { method: 'POST', credentials: 'include' }).catch(() => {});
    setUserId(null);
    navigate('/login', { replace: true });
  }, [navigate]);

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) return;
    fetch('/growth/loyalty', {
      headers: { Authorization: `Bearer ${token}` },
      credentials: 'include',
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.wallet) setLoyaltyWallet(d.wallet);
      })
      .catch(() => {});
  }, []);

  const handleValidateVoucher = async () => {
    if (!voucherCode.trim()) return;
    const subtotal = deliveryFeeData?.total_checkout_semua || 0;
    const firstSeller = products[0]?.seller_id || null;
    try {
      const token = localStorage.getItem('token');
      const res = await fetch('/growth/vouchers/validate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        credentials: 'include',
        body: JSON.stringify({ code: voucherCode.trim(), subtotal, seller_id: firstSeller }),
      });
      const data = await res.json();
      if (!res.ok || !data.valid) {
        setVoucherDiscount(0);
        setVoucherStatus(data.reason || 'Voucher tidak valid');
        return;
      }
      setVoucherDiscount(Number(data.discountAmount || 0));
      setVoucherStatus(`Voucher ${data.voucher?.code} aktif (-Rp ${Number(data.discountAmount || 0).toLocaleString('id-ID')})`);
    } catch {
      setVoucherStatus('Gagal memeriksa voucher');
    }
  };

  const isPickupOnly = Object.values(pickupMethods).every((method) => method === 'diambil');
  const hasDelivery = Object.values(pickupMethods).includes('diantar');

  const fetchProduct = useCallback(
    async (id) => {
      if (productCache.has(id)) {
        return productCache.get(id);
      }
      const data = await withTimeout(retryWithBackoff(() => getProductById(id)));
      const formattedProduct = formatProduct(data, id);
      productCache.set(id, formattedProduct);
      return formattedProduct;
    },
    []
  );

  const fetchUserAddress = useCallback(
    async () => {
      if (!userId) {
        setError('Silakan login terlebih dahulu.');
        navigate('/login');
        return;
      }
      if (!provinces.length || addressLoadedForUser.current === userId) return;
      setIsAddressLoading(true);
      try {
        const userData = await withTimeout(retryWithBackoff(() => getUser(userId)));
        const user = userData.user;
        if (user) {
          let provinsi_id = '';
          let kota_id = '';
          let kecamatan_id = '';
          let kelurahan_id = '';

          if (user.provinsi) {
            const provinceMatch = provinces.find(
              (prov) => normalizeRegionName(prov.name) === normalizeRegionName(user.provinsi)
            );
            provinsi_id = provinceMatch?.id?.toString() || '';
          }

          if (provinsi_id && user.kota_kabupaten) {
            const regencyData = await withTimeout(retryWithBackoff(() => getRegencies(provinsi_id)));
            setRegencies(regencyData);
            const regencyMatch = regencyData.find(
              (reg) => normalizeRegionName(reg.name) === normalizeRegionName(user.kota_kabupaten)
            );
            kota_id = regencyMatch?.id?.toString() || '';
          }

          if (kota_id && user.kecamatan) {
            const districtData = await withTimeout(retryWithBackoff(() => getDistricts(kota_id)));
            setDistricts(districtData);
            const districtMatch = districtData.find(
              (dist) => normalizeRegionName(dist.name) === normalizeRegionName(user.kecamatan)
            );
            kecamatan_id = districtMatch?.id?.toString() || '';
          }

          if (kecamatan_id && user.kelurahan) {
            const villageData = await withTimeout(retryWithBackoff(() => getVillages(kecamatan_id)));
            setVillages(villageData);
            const villageMatch = villageData.find(
              (vil) => normalizeRegionName(vil.name) === normalizeRegionName(user.kelurahan)
            );
            kelurahan_id = villageMatch?.id?.toString() || '';
          }

          const hasAddress = Boolean(
            user.nama_penerima &&
            user.no_telepon &&
            user.alamat_lengkap &&
            user.kode_pos &&
            user.provinsi &&
            user.kota_kabupaten &&
            user.kecamatan &&
            user.kelurahan
          );

          setAddress({
            nama_penerima: user.nama_penerima || '',
            no_telepon: user.no_telepon || '',
            alamat_lengkap: user.alamat_lengkap || '',
            kode_pos: user.kode_pos || '',
            provinsi_name: user.provinsi || '',
            kota_name: user.kota_kabupaten || '',
            kecamatan_name: user.kecamatan || '',
            kelurahan_name: user.kelurahan || '',
            provinsi_id,
            kota_id,
            kecamatan_id,
            kelurahan_id,
          });
          setUserHasAddress(hasAddress);
          addressLoadedForUser.current = userId;
        } else {
          throw new Error('Data pengguna tidak ditemukan.');
        }
      } catch (err) {
        addressLoadedForUser.current = null;
        if ([401, 403, 404].includes(err?.status)) {
          invalidateBuyerSession();
          return;
        }
        setError('Gagal memuat alamat pengguna. Silakan coba lagi.');
      } finally {
        setIsAddressLoading(false);
      }
    },
    [userId, navigate, provinces, invalidateBuyerSession]
  );

  const saveAddress = useCallback(async (addressToSave) => {
    if (!userId) throw new Error('Sesi pengguna tidak tersedia. Silakan masuk kembali.');
    const requiredFields = [
      ['nama_penerima', 'Nama penerima'],
      ['no_telepon', 'Nomor telepon'],
      ['alamat_lengkap', 'Alamat lengkap'],
      ['kode_pos', 'Kode pos'],
      ['provinsi_id', 'Provinsi'],
      ['kota_id', 'Kabupaten/kota'],
      ['kecamatan_id', 'Kecamatan'],
      ['kelurahan_id', 'Kelurahan'],
    ];
    const missing = requiredFields.filter(([field]) => !String(addressToSave[field] || '').trim()).map(([, label]) => label);
    if (missing.length) throw new Error(`Lengkapi alamat terlebih dahulu: ${missing.join(', ')}.`);

    const formData = new FormData();
    requiredFields.forEach(([field]) => formData.append(field, String(addressToSave[field]).trim()));
    const response = await withTimeout(retryWithBackoff(() => updateUser(userId, formData)));
    const savedUser = response?.user || {};

    setAddress({
      ...addressToSave,
      provinsi_name: savedUser.provinsi || addressToSave.provinsi_name || '',
      kota_name: savedUser.kota_kabupaten || addressToSave.kota_name || '',
      kecamatan_name: savedUser.kecamatan || addressToSave.kecamatan_name || '',
      kelurahan_name: savedUser.kelurahan || addressToSave.kelurahan_name || '',
    });
    setUserHasAddress(true);
    addressLoadedForUser.current = userId;
    return response;
  }, [userId]);

  const debouncedFetchDeliveryFee = useCallback(() => {
    if (debounceTimer.current) {
      clearTimeout(debounceTimer.current);
    }
    debounceTimer.current = setTimeout(async () => {
      if (products.length === 0) return;
      try {
        const payload = {
          itemsToCheckout: products.map((product) => ({
            productId: product.id,
            variantId: product.variantId || null,
            qty: quantities[product.id] || 1,
            pickupMethod: pickupMethods[product.id] || pickupMethod,
          })),
          pickupMethod,
        };
        const response = await withTimeout(retryWithBackoff(() => getDeliveryFee(payload), 5, 2000));
        setDeliveryFeeData(response);
        const updatedProducts = products.map((product) => ({
          ...product,
          is_delivery_available: product.is_delivery_available,
        }));
        setProducts(updatedProducts);
        setPickupMethods((prev) =>
          products.reduce((acc, product) => ({
            ...acc,
            [product.id]: product.is_delivery_available ? prev[product.id] || 'diantar' : 'diambil',
          }), prev)
        );
      } catch (err) {
        setError('Gagal menghitung biaya ongkir. Silakan coba lagi nanti atau pilih pengambilan langsung.');
      }
    }, 500);
  }, [products, quantities, pickupMethod, pickupMethods]);

  useEffect(() => {
    const storedUserId = localStorage.getItem('userId');
    const isLoggedIn = localStorage.getItem('isLoggedIn') === 'true';
    if (!isLoggedIn || !storedUserId) {
      setError('Silakan login terlebih dahulu untuk melanjutkan checkout.');
      navigate('/login');
      return;
    }
    setUserId(storedUserId);
  }, [navigate]);

  useEffect(() => {
    const fetchProvincesData = async () => {
      try {
        const provinceData = await withTimeout(retryWithBackoff(() => getProvinces()));
        setProvinces(provinceData);
      } catch (err) {
        setError('Gagal memuat data provinsi.');
      }
    };
    fetchProvincesData();
  }, []);

  useEffect(() => {
    if (address.provinsi_id) {
      withTimeout(retryWithBackoff(() => getRegencies(address.provinsi_id)))
        .then((data) => {
          setRegencies(data);
        })
        .catch((err) => {
          setError(err.message || 'Gagal memuat data kabupaten/kota.');
        });
    } else {
      setRegencies([]);
      setAddress((prev) => ({
        ...prev,
        kota_id: '',
        kecamatan_id: '',
        kelurahan_id: '',
      }));
    }
  }, [address.provinsi_id]);

  useEffect(() => {
    if (address.kota_id) {
      withTimeout(retryWithBackoff(() => getDistricts(address.kota_id)))
        .then((data) => {
          setDistricts(data);
        })
        .catch((err) => {
          setError(err.message || 'Gagal memuat data kecamatan.');
        });
    } else {
      setDistricts([]);
      setAddress((prev) => ({
        ...prev,
        kecamatan_id: '',
        kelurahan_id: '',
      }));
    }
  }, [address.kota_id]);

  useEffect(() => {
    if (address.kecamatan_id) {
      withTimeout(retryWithBackoff(() => getVillages(address.kecamatan_id)))
        .then((data) => {
          setVillages(data);
        })
        .catch((err) => {
          setError(err.message || 'Gagal memuat data kelurahan.');
        });
    } else {
      setVillages([]);
      setAddress((prev) => ({
        ...prev,
        kelurahan_id: '',
      }));
    }
  }, [address.kecamatan_id]);

  useEffect(() => {
    let isMounted = true;

    const loadData = async () => {
      if (!isMounted || !userId) return;
      setIsLoading(true);
      setError(null);

      try {
        const isSeller = localStorage.getItem('isSeller') === 'true';
        const userSellerId = localStorage.getItem('seller_id');

        if (itemsToCheckout.length > 0) {
          const fetchedProducts = await Promise.all(
            itemsToCheckout.map(async (item) => {
              const product = await fetchProduct(item.productId);
              return { ...product, variantId: item.variantId || null };
            })
          );
          if (isSeller && userSellerId) {
            const isOwnProduct = fetchedProducts.some(
              (product) => product.seller_id && String(product.seller_id) === userSellerId
            );
            if (isOwnProduct) {
              setError('Anda tidak dapat membeli barang sendiri sebagai penjual.');
              return;
            }
          }
          if (isMounted) {
            setProducts(fetchedProducts);
            setQuantities(
              itemsToCheckout.reduce((acc, item) => {
                acc[item.productId] = item.qty;
                return acc;
              }, {})
            );
            setPickupMethods(
              fetchedProducts.reduce((acc, product) => ({
                ...acc,
                [product.id]: product.is_delivery_available ? 'diantar' : 'diambil',
              }), {})
            );
          }
        } else if (productId) {
          const formattedProduct = await fetchProduct(productId);
          if (isSeller && userSellerId && formattedProduct.seller_id && String(formattedProduct.seller_id) === userSellerId) {
            setError('Anda tidak dapat membeli barang sendiri sebagai penjual.');
            return;
          }
          if (isMounted) {
            setProducts([formattedProduct]);
            setQuantities({ [productId]: 1 });
            setPickupMethods({ [productId]: formattedProduct.is_delivery_available ? 'diantar' : 'diambil' });
          }
        } else {
          throw new Error('Tidak ada produk yang dipilih untuk checkout.');
        }
      } catch (err) {
        if (isMounted) {
          setError(err.message || 'Gagal memuat detail produk. Silakan coba lagi nanti.');
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    loadData();

    return () => {
      isMounted = false;
    };
  }, [productId, itemsToCheckout, fetchProduct, userId]);

  useEffect(() => {
    if (!userId || !products.length || !provinces.length) return;
    fetchUserAddress();
  }, [userId, products.length, provinces.length, fetchUserAddress]);

  useEffect(() => {
    debouncedFetchDeliveryFee();
  }, [debouncedFetchDeliveryFee]);

  useEffect(() => {
    if (!paymentMethod) {
      setPaymentMethod('cod');
      setSelectedPaymentChannel('');
    }
  }, [paymentMethod]);

  const calculateTotal = () => {
    if (products.length === 0) return 0;
    return deliveryFeeData?.total_checkout_semua || 0;
  };

  const handleQuantityChange = (productId, value) => {
    const product = products.find((p) => p.id === productId);
    const variant = product.variants.find((v) => v.id === product.variantId);
    const maxStock = variant ? variant.stock : product.stock;
    const newQuantity = Math.max(1, Math.min(parseInt(value) || 1, maxStock));
    if (newQuantity > maxStock) {
      setError(`Jumlah untuk ${product.name} melebihi stok tersedia (${maxStock}).`);
      return;
    }
    setQuantities((prev) => ({ ...prev, [productId]: newQuantity }));
    setError(null);
  };

  const handlePickupMethodChange = (productId, method) => {
    const product = products.find((p) => p.id === productId);
    if (method === 'diantar' && !product.is_delivery_available) {
      setError(`Produk ${product.name} tidak mendukung pengiriman.`);
      return;
    }
    setPickupMethods((prev) => ({ ...prev, [productId]: method }));
    setPickupMethod(method);
    if (method === 'diambil' && paymentMethod !== 'cod') {
      setPaymentMethod('cod');
      setSelectedPaymentChannel('');
    } else if (method === 'diantar') {
      setPaymentMethod('cod');
      setSelectedPaymentChannel('');
    }
  };

  const handlePlaceOrder = async () => {
    const hasDelivery = Object.values(pickupMethods).includes('diantar');
    const missingFields = [];
    if (hasDelivery && !userHasAddress) {
      if (!address.nama_penerima) missingFields.push('Nama Penerima');
      if (!address.no_telepon) missingFields.push('Nomor Telepon');
      if (!address.alamat_lengkap) missingFields.push('Alamat Lengkap');
      if (!address.kode_pos) missingFields.push('Kode Pos');
      if (!address.provinsi_id) missingFields.push('Provinsi');
      if (!address.kota_id) missingFields.push('Kabupaten/Kota');
      if (!address.kecamatan_id) missingFields.push('Kecamatan');
      if (!address.kelurahan_id) missingFields.push('Kelurahan');
    }

    if (missingFields.length > 0) {
      setError(`Harap lengkapi: ${missingFields.join(', ')}`);
      return;
    }

    if (!paymentMethod) {
      setError('Silakan pilih metode pembayaran.');
      return;
    }

    if (!userId || localStorage.getItem('isLoggedIn') !== 'true') {
      setError('Silakan login terlebih dahulu untuk melanjutkan checkout.');
      navigate('/login');
      return;
    }

    if (products.length === 0) {
      setError('Produk tidak tersedia. Silakan coba lagi.');
      return;
    }

    for (const product of products) {
      const qty = quantities[product.id] || 1;
      const variant = product.variants.find((v) => v.id === product.variantId);
      const availableStock = variant ? variant.stock : product.stock;
      if (qty > availableStock) {
        setError(`Stok untuk ${product.name} tidak cukup. Tersedia: ${availableStock}, Diminta: ${qty}`);
        return;
      }
      if (pickupMethods[product.id] === 'diantar' && !product.is_delivery_available) {
        setError(`Produk ${product.name} tidak mendukung pengiriman. Silakan ubah ke pengambilan langsung.`);
        return;
      }
    }

    if (!captchaToken) {
      setShowCaptcha(true);
      setError('Silakan verifikasi bahwa Anda bukan robot.');
      return;
    }

    setIsLoading(true);
    setError(null);
    let checkoutCreated = false;
    let checkoutPayments = [];

    try {
      const checkoutPayload = {
        itemsToCheckout: products.map((product) => ({
          productId: product.id,
          variantId: product.variantId || null,
          qty: quantities[product.id] || 1,
          pickupMethod: pickupMethods[product.id] || pickupMethod,
        })),
        pickupMethod: isPickupOnly ? 'diambil' : 'diantar',
        paymentMethod: paymentMethod,
        ...(paymentMethod === 'digital' ? { selectedPaymentChannel } : {}),
        address: hasDelivery && !userHasAddress
          ? {
              nama_penerima: address.nama_penerima,
              no_telepon: address.no_telepon,
              alamat_lengkap: address.alamat_lengkap,
              kode_pos: address.kode_pos,
              provinsi_id: address.provinsi_id.toString(),
              kota_id: address.kota_id.toString(),
              kecamatan_id: address.kecamatan_id.toString(),
              kelurahan_id: address.kelurahan_id.toString(),
            }
          : {},
        captchaToken,
        ...(voucherCode.trim() && voucherDiscount > 0 ? { voucherCode: voucherCode.trim().toUpperCase() } : {}),
        ...(useLoyaltyCoins && loyaltyWallet.coins_balance > 0 ? { useLoyaltyCoins: Number(loyaltyWallet.coins_balance) } : {}),
        ...(sessionStorage.getItem('cihuy_affiliate_ref') ? { affiliateCode: sessionStorage.getItem('cihuy_affiliate_ref') } : {}),
      };
      const checkoutResponse = await withTimeout(retryWithBackoff(() => checkout(checkoutPayload)));
      checkoutCreated = true;
      checkoutPayments = (checkoutResponse.orders || [])
        .filter((order) => order.payment_data)
        .map((order) => ({ ...order, instructions: order.payment_data }));
      if (!userHasAddress && hasDelivery) {
        const formData = new FormData();
        formData.append('nama_penerima', address.nama_penerima);
        formData.append('no_telepon', address.no_telepon);
        formData.append('alamat_lengkap', address.alamat_lengkap);
        formData.append('kode_pos', address.kode_pos);
        formData.append('provinsi_id', address.provinsi_id);
        formData.append('kota_id', address.kota_id);
        formData.append('kecamatan_id', address.kecamatan_id);
        formData.append('kelurahan_id', address.kelurahan_id);
        await updateUser(userId, formData);
      }
      if (checkoutPayments.length) setPaymentInstructions(checkoutPayments);
      else setSuccess(true);
      setShowCaptcha(false);
      setCaptchaToken(null);
    } catch (err) {
      if ([401, 403].includes(err?.status) || err?.needLogin) {
        invalidateBuyerSession();
        return;
      }
      if (checkoutCreated) {
        if (checkoutPayments.length) setPaymentInstructions(checkoutPayments);
        else setSuccess(true);
        setError(null);
        setShowCaptcha(false);
        setCaptchaToken(null);
        return;
      }
      let errorMsg = err.message || 'Gagal memproses pesanan. Silakan coba lagi.';
      if (err.status === 400 && err.message.includes('stock')) {
        errorMsg = 'Kesalahan pada stok produk. Pastikan stok varian tersedia.';
      } else if (err.status === 400 && err.message.includes('Metode pembayaran tidak valid')) {
        errorMsg = 'Metode pembayaran tidak valid. Silakan pilih metode lain atau hubungi dukungan.';
      } else if (err.status === 400 && err.needUpdateAddress) {
        errorMsg = 'Alamat tidak lengkap. Silakan perbarui alamat Anda.';
      } else if (err.message.includes('CAPTCHA')) {
        setShowCaptcha(true);
        errorMsg = 'Silakan verifikasi bahwa Anda bukan robot.';
      } else if (err.message.includes('tidak bisa diantar')) {
        errorMsg = 'Beberapa item tidak mendukung pengiriman. Silakan ubah ke pengambilan langsung.';
      } else if (err.message.includes('timeout')) {
        errorMsg = 'Permintaan ke server terlalu lama. Silakan coba lagi nanti.';
      }
      setError(errorMsg);
    } finally {
      setIsLoading(false);
    }
  };

  return {
    randomCode,
    productName,
    productId,
    navigate,
    itemsToCheckout,
    products,
    setProducts,
    quantities,
    setQuantities,
    address,
    setAddress,
    pickupMethod,
    setPickupMethod,
    paymentMethod,
    setPaymentMethod,
    selectedPaymentChannel,
    setSelectedPaymentChannel,
    isLoading,
    setIsLoading,
    error,
    setError,
    success,
    setSuccess,
    paymentInstructions,
    setPaymentInstructions,
    userHasAddress,
    setUserHasAddress,
    isAddressLoading,
    userId,
    setUserId,
    deliveryFeeData,
    setDeliveryFeeData,
    pickupMethods,
    setPickupMethods,
    showCaptcha,
    setShowCaptcha,
    captchaToken,
    setCaptchaToken,
    provinces,
    setProvinces,
    regencies,
    setRegencies,
    districts,
    setDistricts,
    villages,
    setVillages,
    isPickupOnly,
    hasDelivery,
    fetchProduct,
    fetchUserAddress,
    saveAddress,
    debouncedFetchDeliveryFee,
    calculateTotal,
    handleQuantityChange,
    handlePickupMethodChange,
    handlePlaceOrder,
    voucherCode,
    setVoucherCode,
    voucherDiscount,
    voucherStatus,
    handleValidateVoucher,
    loyaltyWallet,
    useLoyaltyCoins,
    setUseLoyaltyCoins,
  };
};

export default useCheckout;
