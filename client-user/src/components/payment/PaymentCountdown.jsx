import { useEffect, useState } from 'react';

function getRemainingSeconds(expiry) {
  const expiresAt = Date.parse(expiry);
  if (!Number.isFinite(expiresAt)) return null;
  return Math.max(0, Math.ceil((expiresAt - Date.now()) / 1000));
}

function formatCountdown(seconds) {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const remainder = seconds % 60;
  return [hours, minutes, remainder].map((part) => String(part).padStart(2, '0')).join(':');
}

export default function PaymentCountdown({ expiry }) {
  const [remaining, setRemaining] = useState(() => getRemainingSeconds(expiry));

  useEffect(() => {
    setRemaining(getRemainingSeconds(expiry));
    if (!expiry) return undefined;
    const timer = window.setInterval(() => setRemaining(getRemainingSeconds(expiry)), 1000);
    return () => window.clearInterval(timer);
  }, [expiry]);

  if (remaining === null) return null;
  if (remaining === 0) {
    return <p role="status" className="text-sm font-semibold text-[#A33B2F]">Batas waktu pembayaran tercapai. Periksa status transaksi untuk memastikan.</p>;
  }

  return (
    <div className="flex items-center justify-between gap-3 rounded-lg bg-[#FFF6DA] px-3 py-2 text-sm text-[#24333C]">
      <span className="font-medium">Waktu tersisa untuk membayar</span>
      <time className="shrink-0 font-mono text-base font-extrabold tabular-nums" dateTime={`PT${remaining}S`} aria-label={`Sisa waktu pembayaran ${formatCountdown(remaining)}`}>{formatCountdown(remaining)}</time>
    </div>
  );
}
