import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Link } from 'react-router-dom';
import { MapPin, Navigation, ShieldCheck, Store, Truck, Search } from 'lucide-react';

const DEFAULT_CENTER = [-6.2088, 106.8456];
const RADIUS_PRESETS = [2, 5, 10, 25, 50];

const slugify = (s = '') =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)+/g, '');

export default function PetaUmkm() {
  const mapElRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const markersLayerRef = useRef(null);

  const [coords, setCoords] = useState({ lat: DEFAULT_CENTER[0], lng: DEFAULT_CENTER[1] });
  const [radiusKm, setRadiusKm] = useState(25);
  const [verifiedOnly, setVerifiedOnly] = useState(false);
  const [search, setSearch] = useState('');
  const [stores, setStores] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadStores = async (
    latVal = coords.lat,
    lngVal = coords.lng,
    radiusVal = radiusKm,
    verVal = verifiedOnly,
    qVal = search
  ) => {
    setLoading(true);
    try {
      const qs = new URLSearchParams({
        lat: String(latVal),
        lng: String(lngVal),
        radius_km: String(radiusVal),
        verified_only: String(verVal),
        ...(qVal.trim() ? { q: qVal.trim() } : {}),
      });
      const res = await fetch(`/growth/stores/nearby?${qs.toString()}`, { credentials: 'include' });
      const data = await res.json();
      setStores(Array.isArray(data?.stores) ? data.stores : []);
    } catch {
      setStores([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadStores();
  }, [radiusKm, verifiedOnly]);

  useEffect(() => {
    if (!mapElRef.current || mapInstanceRef.current) return;
    const map = L.map(mapElRef.current).setView([coords.lat, coords.lng], 12);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
    }).addTo(map);
    const layer = L.layerGroup().addTo(map);
    mapInstanceRef.current = map;
    markersLayerRef.current = layer;

    return () => {
      map.remove();
      mapInstanceRef.current = null;
      markersLayerRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapInstanceRef.current;
    const layer = markersLayerRef.current;
    if (!map || !layer) return;

    layer.clearLayers();
    map.setView([coords.lat, coords.lng], radiusKm <= 10 ? 13 : radiusKm <= 25 ? 11 : 10);

    L.circleMarker([coords.lat, coords.lng], {
      radius: 9,
      fillColor: '#24333C',
      color: '#FFEEB3',
      weight: 3,
      fillOpacity: 1,
    })
      .bindPopup('<strong>Lokasi Anda</strong>')
      .addTo(layer);

    L.circle([coords.lat, coords.lng], {
      radius: radiusKm * 1000,
      color: '#F47321',
      fillColor: '#FFEEB3',
      fillOpacity: 0.14,
      weight: 1.5,
    }).addTo(layer);

    stores.forEach((s) => {
      if (s.latitude == null || s.longitude == null) return;
      const m = L.circleMarker([s.latitude, s.longitude], {
        radius: 8,
        fillColor: s.is_verified_umkm ? '#0D7A52' : '#F47321',
        color: '#ffffff',
        weight: 2,
        fillOpacity: 0.95,
      });
      m.bindPopup(
        `<div style="min-width:160px">
          <strong>${s.store_name || 'Toko UMKM'}</strong><br/>
          <span>${s.distance_km != null ? `${s.distance_km} km` : '-'} &bull; Ongkir est. Rp ${Number(s.estimated_delivery_fee || 0).toLocaleString('id-ID')}</span>
        </div>`
      );
      m.addTo(layer);
    });
  }, [coords, radiusKm, stores]);

  const detectLocation = () => {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const next = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        setCoords(next);
        loadStores(next.lat, next.lng, radiusKm, verifiedOnly, search);
      },
      () => {}
    );
  };

  return (
    <div className="min-h-screen bg-[#FFFDF7] py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto space-y-5">
        <div className="bg-white rounded-2xl border border-[#DDE5EA] p-5 flex flex-wrap items-center justify-between gap-4">
          <div>
            <span className="inline-block px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#FFEEB3] border border-[#24333C]/20 text-[#24333C] uppercase mb-1">
              PETA HIPERLOKAL
            </span>
            <h1 className="text-2xl font-extrabold text-[#24333C] flex items-center gap-2 tracking-tight">
              <MapPin className="w-5 h-5 text-[#F47321]" /> Peta UMKM Terdekat &amp; Estimasi Ongkir
            </h1>
            <p className="text-xs text-[#526470] mt-1">
              Temukan pengrajin dan toko UMKM lokal berdasarkan jarak GPS dan estimasi pengiriman dinamis.
            </p>
          </div>
          <button
            type="button"
            onClick={detectLocation}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#24333C] hover:bg-[#1B272E] text-white text-xs font-bold transition-colors cursor-pointer"
          >
            <Navigation className="w-4 h-4 text-[#FFEEB3]" /> Gunakan Lokasi Saya
          </button>
        </div>

        <div className="bg-white rounded-2xl border border-[#DDE5EA] p-4 space-y-3">
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex-1 min-w-[220px] relative">
              <Search className="w-4 h-4 text-[#8EA8C3] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && loadStores()}
                placeholder="Cari nama toko, kecamatan, atau kota..."
                className="w-full pl-9 pr-3 py-2 border border-[#DDE5EA] bg-[#F8FAFC] rounded-xl text-xs sm:text-sm text-[#24333C] focus:bg-white focus:outline-none focus:border-[#24333C]"
              />
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {RADIUS_PRESETS.map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setRadiusKm(r)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                    radiusKm === r
                      ? 'bg-[#FFEEB3] border-[#24333C] text-[#24333C]'
                      : 'bg-[#F8FAFC] border-[#DDE5EA] text-[#526470] hover:border-[#24333C]'
                  }`}
                >
                  ≤ {r} km
                </button>
              ))}
            </div>

            <label className="inline-flex items-center gap-2 text-xs font-bold text-[#24333C] cursor-pointer px-3 py-1.5 rounded-xl border border-[#DDE5EA] bg-[#F8FAFC]">
              <input
                type="checkbox"
                checked={verifiedOnly}
                onChange={(e) => setVerifiedOnly(e.target.checked)}
                className="accent-[#F47321]"
              />
              UMKM Terverifikasi Saja
            </label>

            <button
              type="button"
              onClick={() => loadStores()}
              className="px-4 py-2 rounded-xl bg-[#F47321] hover:bg-[#D96218] text-white text-xs font-bold transition-colors cursor-pointer"
            >
              Cari Area
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 bg-white rounded-2xl border border-[#DDE5EA] overflow-hidden">
            <div ref={mapElRef} className="w-full h-[460px] z-0" />
          </div>

          <div className="lg:col-span-5 space-y-3 max-h-[460px] overflow-y-auto pr-1">
            {loading ? (
              <div className="p-8 text-center text-xs text-[#526470] bg-white rounded-2xl border border-[#DDE5EA]">
                Memuat peta toko UMKM sekitar...
              </div>
            ) : !stores.length ? (
              <div className="p-8 text-center text-xs text-[#526470] bg-white rounded-2xl border border-[#DDE5EA]">
                Belum ada toko UMKM dalam radius {radiusKm} km. Coba perbesar radius pencarian.
              </div>
            ) : (
              stores.map((store) => (
                <div
                  key={store.id}
                  className="bg-white rounded-2xl border border-[#DDE5EA] p-4 space-y-2.5 hover:border-[#24333C] transition-colors"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="font-bold text-sm text-[#24333C] flex items-center gap-1.5 truncate">
                        <Store className="w-4 h-4 text-[#F47321] shrink-0" />
                        <span className="truncate">{store.store_name}</span>
                      </h3>
                      <p className="text-[11px] text-[#526470] mt-0.5 truncate">
                        {[store.kecamatan, store.kabupaten, store.provinsi].filter(Boolean).join(', ') ||
                          store.store_address ||
                          'Lokasi UMKM'}
                      </p>
                    </div>
                    {store.is_verified_umkm ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#ECF7F3] border border-[#B4D7CD] text-[#0D7A52] shrink-0">
                        <ShieldCheck className="w-3 h-3" /> Terverifikasi
                      </span>
                    ) : null}
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs pt-2 border-t border-[#DDE5EA]">
                    <div className="flex items-center gap-3 text-[#24333C]">
                      <span>
                        Jarak: <strong>{store.distance_km != null ? `${store.distance_km} km` : 'Terdaftar'}</strong>
                      </span>
                      <span className="inline-flex items-center gap-1 text-[#0D7A52] font-bold">
                        <Truck className="w-3.5 h-3.5" /> Est. Rp{' '}
                        {Number(store.estimated_delivery_fee || 0).toLocaleString('id-ID')}
                      </span>
                    </div>
                    <Link
                      to={`/seller/${slugify(store.store_name || 'toko')}/${store.id}`}
                      className="px-3 py-1.5 rounded-xl bg-[#FFEEB3] hover:bg-[#F47321] border border-[#24333C]/20 hover:border-[#F47321] text-[#24333C] hover:text-white text-xs font-bold transition-colors"
                    >
                      Kunjungi Toko
                    </Link>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
