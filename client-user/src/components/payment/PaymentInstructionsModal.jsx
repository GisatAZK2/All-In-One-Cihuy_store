import { useEffect, useRef, useState } from 'react';
import QRCode from 'qrcode';
import PaymentCountdown from './PaymentCountdown';

const money = (value) => `Rp ${Number(value || 0).toLocaleString('id-ID')}`;

function CopyValue({ value, label }) {
  const [copied, setCopied] = useState(false);
  if (!value) return null;
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(String(value));
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      setCopied(false);
    }
  };
  return (
    <div className="flex min-w-0 items-center gap-2 rounded-lg border border-[#DDE5EA] bg-white p-3">
      <span className="min-w-0 flex-1 break-all font-mono text-base font-semibold text-[#24333C]">{value}</span>
      <button type="button" onClick={copy} className="min-h-11 shrink-0 rounded-md px-3 text-sm font-bold text-[#087A57] hover:bg-[#ECF7F3] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#087A57]" aria-label={`Salin ${label}`}>
        {copied ? 'Tersalin' : 'Salin'}
      </button>
    </div>
  );
}

function instructionsFor(payment) {
  if (payment.instructions) return payment.instructions;
  if (payment.payment_info?.instructions) return payment.payment_info.instructions;
  return null;
}

function QrCodeBlock({ image, value, channel }) {
  const [generatedImage, setGeneratedImage] = useState('');
  const [generationFailed, setGenerationFailed] = useState(false);

  useEffect(() => {
    let active = true;
    setGeneratedImage('');
    setGenerationFailed(false);

    if (!image && value) {
      QRCode.toDataURL(value, {
        errorCorrectionLevel: 'M',
        margin: 2,
        width: 280,
        color: { dark: '#24333C', light: '#FFFFFF' },
      })
        .then((dataUrl) => {
          if (active) setGeneratedImage(dataUrl);
        })
        .catch(() => {
          if (active) setGenerationFailed(true);
        });
    }

    return () => { active = false; };
  }, [image, value]);

  const qrImage = image || generatedImage;

  return (
    <div className="space-y-3">
      <div className="flex justify-center rounded-lg border border-[#DDE5EA] bg-white p-4">
        {qrImage ? (
          <img src={qrImage} alt={`Kode QR pembayaran ${channel}`} width="280" height="280" className="h-64 w-64 max-w-full object-contain" />
        ) : generationFailed ? (
          <p role="status" className="max-w-sm py-8 text-center text-sm leading-6 text-[#526470]">Gambar QR tidak dapat dibuat. Buka kode pembayaran di bawah untuk menyalinnya ke aplikasi yang mendukung QRIS.</p>
        ) : (
          <div role="status" aria-live="polite" className="flex h-64 w-64 max-w-full items-center justify-center bg-[#F5F7F8] text-center text-sm text-[#526470]">Menyiapkan kode QR...</div>
        )}
      </div>
      <p className="text-center text-sm text-[#526470]">Pindai kode ini melalui aplikasi bank atau e-wallet yang mendukung QRIS.</p>
      {value ? (
        <details className="rounded-lg border border-[#DDE5EA] bg-[#F7F9FA] px-3 py-2">
          <summary className="min-h-8 cursor-pointer content-center text-sm font-semibold text-[#24333C] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#087A57]">Tidak bisa memindai? Tampilkan kode QRIS</summary>
          <div className="mt-3"><CopyValue value={value} label="data QRIS" /></div>
        </details>
      ) : null}
    </div>
  );
}

export default function PaymentInstructionsModal({ payments = [], onClose, onCheckStatus }) {
  const closeRef = useRef(null);
  const dialogRef = useRef(null);
  const onCloseRef = useRef(onClose);
  const checkingRef = useRef(false);
  const previousFocusRef = useRef(null);
  const [checkingId, setCheckingId] = useState(null);
  const [results, setResults] = useState({});

  onCloseRef.current = onClose;
  useEffect(() => {
    if (!payments.length) return undefined;
    previousFocusRef.current = document.activeElement;
    closeRef.current?.focus();
    const onKeyDown = (event) => {
      if (event.key === 'Escape' && !checkingRef.current) onCloseRef.current?.();
      if (event.key === 'Tab') {
        const controls = [...(dialogRef.current?.querySelectorAll('button:not(:disabled), a[href], summary, [tabindex]:not([tabindex="-1"])') || [])];
        if (!controls.length) return;
        const first = controls[0];
        const last = controls[controls.length - 1];
        if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
        else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      previousFocusRef.current?.focus?.();
    };
  }, [payments.length]);

  if (!payments.length) return null;

  const checkStatus = async (payment) => {
    setCheckingId(payment.id);
    checkingRef.current = true;
    try {
      const result = await onCheckStatus?.(payment.id);
      setResults((current) => ({ ...current, [payment.id]: result?.payment_status || 'pending' }));
    } catch (error) {
      setResults((current) => ({ ...current, [payment.id]: error.message || 'Status belum tersedia.' }));
    } finally {
      checkingRef.current = false;
      setCheckingId(null);
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-[#14212acc] p-3 sm:p-6" onMouseDown={(event) => { if (event.target === event.currentTarget && !checkingId) onClose?.(); }}>
      <section ref={dialogRef} role="dialog" aria-modal="true" aria-labelledby="payment-instructions-title" className="max-h-[92vh] w-full max-w-xl overflow-y-auto overscroll-contain rounded-2xl border border-[#DDE5EA] bg-[#FFFDF7] shadow-xl">
        <header className="sticky top-0 z-10 flex items-start justify-between gap-4 border-b border-[#DDE5EA] bg-[#FFFDF7] px-5 py-4 sm:px-6">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.12em] text-[#087A57]">Pembayaran aman oleh Midtrans</p>
            <h2 id="payment-instructions-title" className="mt-1 text-xl font-extrabold text-[#24333C]">Selesaikan pembayaran</h2>
          </div>
          <button ref={closeRef} type="button" onClick={onClose} className="min-h-11 min-w-11 rounded-lg border border-[#DDE5EA] text-xl text-[#24333C] hover:bg-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#087A57]" aria-label="Tutup instruksi pembayaran">×</button>
        </header>
        <div className="space-y-4 p-4 sm:p-6">
          {payments.map((payment) => {
            const instructions = instructionsFor(payment) || {};
            const channel = payment.payment_info?.channel_name || payment.channel_name || payment.payment_channel || 'Pembayaran digital';
            const expiry = instructions.payment_expiry || payment.payment_expiry || payment.payment_info?.expiry_date;
            const result = results[payment.id];
            const deepLink = typeof instructions.deeplink === 'string' && (/^https:\/\//i.test(instructions.deeplink) || /^(gojek|gopay|shopeeid):\/\//i.test(instructions.deeplink))
              ? instructions.deeplink : null;
            return (
              <article key={payment.id} className="space-y-4 rounded-xl border border-[#DDE5EA] bg-white p-4 sm:p-5">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div><h3 className="font-bold text-[#24333C]">{channel}</h3><p className="mt-1 text-xs text-[#526470]">Pesanan #{String(payment.id).slice(0, 8)}</p></div>
                  <p className="text-lg font-extrabold tabular-nums text-[#F47321]">{money(payment.total_price)}</p>
                </div>
                {payment.payment_status === 'pending' && expiry ? <PaymentCountdown expiry={expiry} /> : null}

                {instructions.qr_image || instructions.qr_string ? <QrCodeBlock image={instructions.qr_image} value={instructions.qr_string} channel={channel} /> : null}

                {instructions.va_number ? <div><p className="mb-2 text-sm font-semibold text-[#526470]">{instructions.bank ? `Nomor Virtual Account ${String(instructions.bank).toUpperCase()}` : 'Nomor pembayaran'}</p><CopyValue value={instructions.va_number} label="nomor virtual account" /></div> : null}
                {instructions.biller_code ? <div><p className="mb-2 text-sm font-semibold text-[#526470]">Kode perusahaan</p><CopyValue value={instructions.biller_code} label="kode perusahaan" /></div> : null}
                {instructions.bill_key ? <div><p className="mb-2 text-sm font-semibold text-[#526470]">Kode pembayaran Mandiri</p><CopyValue value={instructions.bill_key} label="kode pembayaran" /></div> : null}
                {instructions.payment_code ? <div><p className="mb-2 text-sm font-semibold text-[#526470]">Kode pembayaran {instructions.store ? `(${instructions.store})` : ''}</p><CopyValue value={instructions.payment_code} label="kode pembayaran" /></div> : null}

                {Array.isArray(instructions.guidance) && instructions.guidance.length ? (
                  <ol className="list-decimal space-y-1 pl-5 text-sm leading-6 text-[#24333C]">
                    {instructions.guidance.map((step) => <li key={step}>{step}</li>)}
                  </ol>
                ) : null}

                {deepLink ? <a href={deepLink} className="flex min-h-12 items-center justify-center rounded-lg bg-[#24333C] px-4 text-sm font-bold text-white hover:bg-[#354954] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#087A57]">Buka aplikasi pembayaran</a> : null}
                {!instructions.qr_image && !instructions.qr_string && !instructions.va_number && !instructions.payment_code && !instructions.bill_key && !deepLink ? <p className="rounded-lg bg-[#FFF6DA] p-3 text-sm leading-6 text-[#24333C]">Instruksi pembayaran belum tersedia. Periksa status transaksi atau hubungi bantuan dengan nomor pesanan ini.</p> : null}

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#DDE5EA] pt-3 text-sm">
                  <p className="text-[#526470]">{expiry ? `Batas bayar: ${new Date(expiry).toLocaleString('id-ID')}` : 'Selesaikan pembayaran sebelum transaksi kedaluwarsa.'}</p>
                  <button type="button" onClick={() => checkStatus(payment)} disabled={checkingId === payment.id} className="min-h-11 rounded-lg border border-[#24333C] px-4 font-bold text-[#24333C] hover:bg-[#F2F5F6] disabled:cursor-wait disabled:opacity-60 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#087A57]">
                    {checkingId === payment.id ? 'Memeriksa…' : 'Periksa status'}
                  </button>
                </div>
                {result ? <p role="status" aria-live="polite" className="text-sm font-semibold text-[#087A57]">{result === 'success' ? 'Pembayaran berhasil dikonfirmasi.' : result === 'pending' ? 'Pembayaran masih menunggu. Anda dapat menutup jendela ini dan melanjutkan nanti dari Status Pesanan.' : `Status: ${result}`}</p> : null}
              </article>
            );
          })}
          <p className="text-center text-sm leading-6 text-[#526470]">Belum membayar? Tutup instruksi ini kapan saja. Pesanan tetap tersimpan dan pembayarannya dapat dibuka kembali dari menu Status Pesanan.</p>
        </div>
      </section>
    </div>
  );
}
