import React, { useEffect, useState } from 'react';
import { Award, Coins, Share2, Copy, Check } from 'lucide-react';

export default function LoyaltyAffiliate() {
  const [loyalty, setLoyalty] = useState({ wallet: { coins_balance: 0, lifetime_earned: 0, tier: 'Bronze' }, transactions: [] });
  const [affiliate, setAffiliate] = useState({ links: [], commissions: [] });
  const [copiedCode, setCopiedCode] = useState('');

  useEffect(() => {
    const token = localStorage.getItem('token');
    const headers = token ? { Authorization: `Bearer ${token}` } : {};
    Promise.all([
      fetch('/growth/loyalty', { headers, credentials: 'include' }).then((r) => (r.ok ? r.json() : null)),
      fetch('/growth/affiliate', { headers, credentials: 'include' }).then((r) => (r.ok ? r.json() : null)),
    ]).then(([lData, aData]) => {
      if (lData?.wallet) setLoyalty(lData);
      if (aData?.links) setAffiliate(aData);
    });
  }, []);

  const copyLink = (link) => {
    const shareUrl = `${window.location.origin}/detail/produk/promo/${link.product_id}?ref=${link.code}`;
    navigator.clipboard.writeText(shareUrl);
    setCopiedCode(link.code);
    setTimeout(() => setCopiedCode(''), 2000);
  };

  return (
    <div className="min-h-screen bg-[#FFFDF7] py-6 px-4 sm:px-6 lg:px-8">
      <div className="max-w-5xl mx-auto space-y-6">
        <div className="bg-[#24333C] text-white rounded-2xl p-6 shadow-md flex flex-wrap items-center justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FFEEB3] text-[#24333C] text-xs font-bold mb-2">
              <Award className="w-3.5 h-3.5" /> Tier Member: {loyalty.wallet.tier || 'Bronze'}
            </span>
            <h1 className="text-2xl font-bold flex items-center gap-2">
              <Coins className="w-6 h-6 text-[#FFEEB3]" /> Loyalty Coins & Affiliate Lokal
            </h1>
            <p className="text-sm text-gray-300 mt-1">
              Kumpulkan koin dari setiap pesanan selesai & bagikan tautan produk UMKM untuk komisi 3%!
            </p>
          </div>
          <div className="text-right bg-white/10 px-5 py-3 rounded-xl">
            <p className="text-xs text-gray-300">Saldo Koin Tersedia</p>
            <p className="text-3xl font-extrabold text-[#FFEEB3]">
              {Number(loyalty.wallet.coins_balance || 0).toLocaleString('id-ID')}
            </p>
            <p className="text-[11px] text-gray-300">1 Koin = Rp 1 Potongan Checkout</p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white rounded-2xl border border-gray-200 p-5 space-y-3">
            <h2 className="font-bold text-[#24333C]">Riwayat Perolehan & Redeem Koin</h2>
            {!loyalty.transactions.length ? (
              <p className="text-sm text-gray-500">Belum ada mutasi koin. Selesaikan pesanan untuk mulai mendapat koin!</p>
            ) : (
              <div className="space-y-2 max-h-80 overflow-y-auto">
                {loyalty.transactions.map((tx) => (
                  <div key={tx.id} className="flex items-center justify-between p-3 rounded-xl border text-xs">
                    <div>
                      <p className="font-semibold text-[#24333C]">{tx.description}</p>
                      <p className="text-gray-500">{new Date(tx.created_at).toLocaleDateString('id-ID')}</p>
                    </div>
                    <span className={`font-bold ${tx.delta >= 0 ? 'text-emerald-600' : 'text-red-600'}`}>
                      {tx.delta >= 0 ? `+${tx.delta}` : tx.delta}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="bg-white rounded-2xl border border-gray-200 p-5 space-y-3">
            <h2 className="font-bold text-[#24333C] flex items-center gap-2">
              <Share2 className="w-4 h-4 text-[#F47321]" /> Tautan Affiliate Lokal Saya ({affiliate.links.length})
            </h2>
            <p className="text-xs text-gray-500">
              Buat tautan affiliate langsung dari halaman Detail Produk mana pun dengan tombol &quot;Bagikan Affiliate&quot;.
            </p>
            {!affiliate.links.length ? (
              <p className="text-sm text-gray-500 py-4">Belum ada link affiliate yang dibuat.</p>
            ) : (
              <div className="space-y-2 max-h-80 overflow-y-auto">
                {affiliate.links.map((link) => (
                  <div key={link.id} className="p-3 rounded-xl border space-y-1.5 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-[#F47321]">Kode: {link.code}</span>
                      <button
                        type="button"
                        onClick={() => copyLink(link)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#FFEEB3] text-[#24333C] font-semibold"
                      >
                        {copiedCode === link.code ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                        {copiedCode === link.code ? 'Tersalin' : 'Salin Link'}
                      </button>
                    </div>
                    <p className="text-gray-700 font-medium">{link.product_name || `Produk ${String(link.product_id).slice(0, 8)}`}</p>
                    <p className="text-gray-500">
                      Klik: {link.clicks_count} | Pembelian Berhasil: {link.conversions_count} | Komisi:{' '}
                      <strong>Rp {Number(link.total_commission_earned || 0).toLocaleString('id-ID')}</strong>
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

