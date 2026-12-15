import React, { useEffect, useState } from 'react';
import { ShieldCheck, UploadCloud, AlertCircle, RefreshCw } from 'lucide-react';
import { showSuccess, showError } from '../../../ui/SwetAlert';
import {
  PageHeader,
  StatusBadge,
  enterpriseInputClass,
  enterpriseLabelClass,
  enterprisePrimaryButtonClass,
  enterpriseSecondaryButtonClass,
} from '@/components/ui/enterprise-kit';

const APP_URL = process.env.NEXT_PUBLIC_API_URL || '';
const API_KEY = process.env.NEXT_PUBLIC_API_KEY || '';

function sellerAuthHeader() {
  const token = localStorage.getItem('seller_token') || localStorage.getItem('token') || '';
  return {
    'x-api-key': API_KEY,
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

export default function KycVerification() {
  const [sellerInfo, setSellerInfo] = useState<any>(null);
  const [latestSubmission, setLatestSubmission] = useState<any>(null);
  const [ownerFullName, setOwnerFullName] = useState('');
  const [ktpMasked, setKtpMasked] = useState('');
  const [nibNumber, setNibNumber] = useState('');
  const [ktpFile, setKtpFile] = useState<File | null>(null);
  const [nibFile, setNibFile] = useState<File | null>(null);
  const [storeFile, setStoreFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const fetchStatus = async () => {
    try {
      const res = await fetch(`${APP_URL}/seller/V1/kyc/status`, {
        headers: sellerAuthHeader(),
        credentials: 'include',
      });
      const data = await res.json();
      if (data?.seller) setSellerInfo(data.seller);
      if (data?.latest_submission) setLatestSubmission(data.latest_submission);
    } catch {
      showError('Gagal memeriksa status KYC toko');
    }
  };

  useEffect(() => {
    fetchStatus();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ownerFullName.trim() || !ktpMasked.trim()) {
      showError('Nama pemilik dan nomor KTP wajib diisi');
      return;
    }
    setSubmitting(true);
    try {
      const fd = new FormData();
      fd.append('owner_full_name', ownerFullName.trim());
      fd.append('ktp_number_masked', ktpMasked.trim());
      if (nibNumber.trim()) fd.append('nib_number', nibNumber.trim());
      if (ktpFile) fd.append('ktp_image', ktpFile);
      if (nibFile) fd.append('business_doc', nibFile);
      if (storeFile) fd.append('store_photo', storeFile);

      const res = await fetch(`${APP_URL}/seller/V1/kyc/submit`, {
        method: 'POST',
        headers: sellerAuthHeader(),
        credentials: 'include',
        body: fd,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal mengirim KYC');
      showSuccess('Pengajuan KYC UMKM berhasil dikirim & menunggu kurasi Admin');
      fetchStatus();
    } catch (err: any) {
      showError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        badge="KEUANGAN & AKUN"
        title="Verifikasi KYC & Kurasi UMKM"
        subtitle="Lengkapi berkas KTP dan NIB usaha untuk memperoleh lencana resmi UMKM Terverifikasi pada Storefront."
        actions={
          <div className="flex items-center gap-2.5">
            {sellerInfo?.is_verified_umkm ? (
              <StatusBadge variant="success">
                <ShieldCheck className="w-3.5 h-3.5" /> UMKM Terverifikasi
              </StatusBadge>
            ) : (
              <StatusBadge variant="warning">
                Status KYC: {sellerInfo?.kyc_status || 'unverified'}
              </StatusBadge>
            )}
            <button
              type="button"
              onClick={fetchStatus}
              className={enterpriseSecondaryButtonClass}
            >
              <RefreshCw className="w-4 h-4" />
              <span>Cek Status</span>
            </button>
          </div>
        }
      />

      {sellerInfo?.is_suspended ? (
        <div className="p-4 rounded-2xl bg-[#FEF2F2] border border-[#FECACA] text-[#C82828] flex items-start gap-3">
          <AlertCircle className="h-5 w-5 shrink-0 mt-0.5" />
          <div>
            <p className="font-bold text-sm">Toko Sedang Disuspend Sementara</p>
            <p className="text-xs mt-0.5">
              Alasan: {sellerInfo.suspended_reason || 'Dalam peninjauan Admin'}
            </p>
          </div>
        </div>
      ) : null}

      {latestSubmission ? (
        <div className="bg-[#FFEEB3]/60 border border-[#24333C]/20 p-5 rounded-2xl space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-[#24333C]">
              Riwayat Pengajuan Terakhir
            </span>
            <StatusBadge
              variant={
                latestSubmission.status === 'approved'
                  ? 'success'
                  : latestSubmission.status === 'rejected'
                    ? 'danger'
                    : 'warning'
              }
            >
              {latestSubmission.status}
            </StatusBadge>
          </div>
          <p className="text-xs text-[#24333C]">
            Pemilik: <strong>{latestSubmission.owner_full_name}</strong> • NIB:{' '}
            {latestSubmission.nib_number || '-'}
          </p>
          {latestSubmission.review_notes ? (
            <p className="text-xs text-[#C82828] font-medium">
              Catatan Reviewer: {latestSubmission.review_notes}
            </p>
          ) : null}
        </div>
      ) : null}

      <form
        onSubmit={handleSubmit}
        className="bg-white border border-[#DDE5EA] rounded-2xl p-6 space-y-5 max-w-4xl"
      >
        <div className="border-b border-[#DDE5EA] pb-3.5">
          <h2 className="text-base font-bold text-[#24333C]">Formulir Pengajuan KYC</h2>
          <p className="text-xs text-[#526470]">
            Pastikan foto dokumen terlihat jelas dan sesuai identitas pemilik usaha.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className={enterpriseLabelClass} htmlFor="kyc-owner">
              Nama Lengkap Sesuai KTP
            </label>
            <input
              id="kyc-owner"
              value={ownerFullName}
              onChange={(e) => setOwnerFullName(e.target.value)}
              placeholder="Contoh: Budi Santoso"
              className={enterpriseInputClass}
            />
          </div>
          <div>
            <label className={enterpriseLabelClass} htmlFor="kyc-ktp">
              NIK / KTP
            </label>
            <input
              id="kyc-ktp"
              value={ktpMasked}
              onChange={(e) => setKtpMasked(e.target.value)}
              placeholder="3201********1234"
              className={enterpriseInputClass}
            />
          </div>
          <div className="sm:col-span-2">
            <label className={enterpriseLabelClass} htmlFor="kyc-nib">
              Nomor NIB / SKU (Opsional)
            </label>
            <input
              id="kyc-nib"
              value={nibNumber}
              onChange={(e) => setNibNumber(e.target.value)}
              placeholder="Nomor Induk Berusaha"
              className={enterpriseInputClass}
            />
          </div>
          <div>
            <label className={enterpriseLabelClass} htmlFor="kyc-ktp-file">
              Foto KTP
            </label>
            <input
              id="kyc-ktp-file"
              type="file"
              accept="image/*"
              onChange={(e) => setKtpFile(e.target.files?.[0] || null)}
              className={enterpriseInputClass}
            />
          </div>
          <div>
            <label className={enterpriseLabelClass} htmlFor="kyc-nib-file">
              Dokumen NIB / Izin Usaha
            </label>
            <input
              id="kyc-nib-file"
              type="file"
              accept="image/*,.pdf"
              onChange={(e) => setNibFile(e.target.files?.[0] || null)}
              className={enterpriseInputClass}
            />
          </div>
          <div className="sm:col-span-2">
            <label className={enterpriseLabelClass} htmlFor="kyc-store-file">
              Foto Tampak Depan Toko / Workshop UMKM
            </label>
            <input
              id="kyc-store-file"
              type="file"
              accept="image/*"
              onChange={(e) => setStoreFile(e.target.files?.[0] || null)}
              className={enterpriseInputClass}
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={submitting}
          className={enterprisePrimaryButtonClass}
        >
          <UploadCloud className="w-4 h-4" />
          <span>{submitting ? 'Mengunggah Dokumen...' : 'Ajukan Verifikasi KYC'}</span>
        </button>
      </form>
    </div>
  );
}
