'use client';

import React from 'react';
import { CheckCircle2, ShieldCheck, Store } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface AuthSplitShellProps {
  roleBadge?: string;
  title: string;
  subtitle: string;
  highlights?: string[];
  headerRight?: React.ReactNode;
  children: React.ReactNode;
  wide?: boolean;
  showShowcase?: boolean;
  cardClassName?: string;
}

const DEFAULT_HIGHLIGHTS = [
  'Pengawasan & operasional UMKM lokal terpadu dalam satu ekosistem',
  'Transaksi QRIS & Midtrans transparan dengan pencatatan terstruktur',
  'Komunikasi realtime & verifikasi KYC pelaku usaha yang terpercaya',
];

export function AuthSplitShell({
  roleBadge = 'CIHUY STORE',
  title,
  subtitle,
  highlights = DEFAULT_HIGHLIGHTS,
  headerRight,
  children,
  wide = false,
  showShowcase = true,
  cardClassName,
}: AuthSplitShellProps) {
  return (
    <div className="min-h-screen flex flex-col bg-[#FEF9E3] text-[#24333C]">
      {/* Top White Header Bar */}
      <header className="h-16 bg-white border-b border-[#DCE3E9] px-4 sm:px-12 lg:px-16 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-3">
          <div className="h-9 w-9 rounded-lg bg-[#FFEEB3] border border-[#24333C] flex items-center justify-center p-1.5 shrink-0">
            <img
              src="/Logo-Aplikasi.svg"
              alt="Cihuy Store Logo"
              className="h-full w-full object-contain"
            />
          </div>
          <div className="leading-tight">
            <div className="text-sm font-extrabold tracking-tight text-[#24333C]">
              CIHUY STORE
            </div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-[#F47321]">
              {roleBadge}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3 text-xs font-semibold text-[#526470]">
          {headerRight || (
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[6px] bg-[#E8F9F2] border border-[#B4D7CD] text-[#0D7A52]">
              <ShieldCheck className="w-3.5 h-3.5 text-[#0D7A52]" />
              <span>Akses Resmi Terenkripsi</span>
            </span>
          )}
        </div>
      </header>

      {/* Main Split Canvas */}
      <main className="flex-1 flex items-center justify-center px-4 py-8 sm:px-12 lg:px-16 lg:py-10 bg-[#FEF9E3]">
        <div
          className={cn(
            'w-full mx-auto grid grid-cols-1 items-center',
            showShowcase ? 'max-w-6xl gap-10 lg:grid-cols-12 lg:gap-12' : 'max-w-3xl gap-0'
          )}
        >
          {/* Left Showcase directly on #FEF9E3 */}
          {showShowcase && <section
            className={cn(
              'hidden lg:flex flex-col justify-center space-y-5',
              wide ? 'lg:col-span-5' : 'lg:col-span-6'
            )}
          >
            <div>
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-[6px] bg-[#FFEEB3] border border-[#24333C] text-[11px] font-bold uppercase tracking-wider text-[#24333C] mb-4">
                <Store className="w-3.5 h-3.5 text-[#F47321]" />
                <span>{roleBadge}</span>
              </div>

              <h1 className="text-[28px] font-bold text-[#24333C] tracking-tight leading-snug">
                {title}
              </h1>
              <p className="text-xs font-bold uppercase tracking-wider text-[#F47321] mt-1">
                {subtitle}
              </p>
              <p className="text-sm text-[#64748B] leading-relaxed mt-3">
                Kelola katalog UMKM, verifikasi toko, pesanan harian, dan pembayaran Midtrans/QRIS secara real-time dengan antarmuka yang seragam dan presisi.
              </p>
            </div>

            <div className="bg-white border border-[#DCE3E9] rounded-[12px] p-5 space-y-3 shadow-xs">
              <div className="flex items-center gap-3 pb-3 border-b border-[#DCE3E9]">
                <div className="h-12 w-12 rounded-xl bg-[#FFEEB3] border border-[#24333C]/20 p-2 flex items-center justify-center shrink-0">
                  <img
                    alt="CIHUY Store Logo"
                    className="w-full h-full object-contain"
                    src="/Logo-Aplikasi.svg"
                  />
                </div>
                <div>
                  <div className="text-sm font-bold text-[#24333C]">Ekosistem UMKM Terpadu</div>
                  <div className="text-xs text-[#64748B]">Terhubung dengan Buyer Storefront &amp; Midtrans</div>
                </div>
              </div>

              <div className="space-y-2.5">
                {highlights.map((item) => (
                  <div key={item} className="flex items-start gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-[#0D7A52] mt-0.5 shrink-0" />
                    <span className="text-xs font-medium text-[#24333C] leading-relaxed">
                      {item}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </section>}

          {/* Right Form Card */}
          <section
            className={cn(
              'w-full mx-auto',
              showShowcase
                ? wide ? 'lg:col-span-7 max-w-2xl' : 'lg:col-span-6 max-w-[460px]'
                : 'max-w-3xl'
            )}
          >
            <div
              className={cn(
                'bg-white border border-[#DCE3E9] rounded-[16px] p-6 sm:p-8 shadow-[0px_12px_28px_0px_#24333D24]',
                cardClassName
              )}
            >
              <div className="lg:hidden flex flex-col items-center text-center mb-6">
                <div className="h-14 w-14 rounded-xl bg-[#FFEEB3] border border-[#24333C] p-2 mb-3">
                  <img
                    alt="CIHUY Store Logo"
                    className="w-full h-full object-contain"
                    src="/Logo-Aplikasi.svg"
                  />
                </div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#F47321]">
                  {roleBadge}
                </span>
              </div>
              {children}
            </div>
          </section>
        </div>
      </main>

      {/* Sticky Dark Ink Footer */}
      <footer className="bg-[#24333C] text-[#FFEEB3] py-4 px-4 sm:px-12 lg:px-16 border-t border-[#24333C]">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 text-xs">
          <span className="font-medium">© 2026 Cihuy Store — Platform Operasional UMKM Lokal.</span>
          <div className="flex items-center gap-4 text-white/90">
            <span>Pembayaran QRIS &amp; Midtrans</span>
            <span className="text-[#64748B]">•</span>
            <span>Dukungan Mitra Terverifikasi</span>
          </div>
        </div>
      </footer>
    </div>
  );
}

