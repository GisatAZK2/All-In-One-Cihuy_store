'use client';

import React, { useEffect } from 'react';
import { Check, ChevronLeft, ChevronRight, Inbox, Search, X } from 'lucide-react';
import { cn } from '@/lib/utils';

export const enterpriseInputClass =
  'w-full px-3.5 py-2.5 rounded-xl border border-[#DDE5EA] bg-white text-sm text-[#24333C] placeholder:text-[#8EA8C3] focus:outline-none focus:border-[#24333C] focus:ring-2 focus:ring-[#FFEEB3]/60 transition-colors disabled:bg-[#F8FAFC] disabled:text-[#526470] disabled:cursor-not-allowed';

export const enterpriseSelectClass =
  'w-full px-3.5 py-2.5 rounded-xl border border-[#DDE5EA] bg-white text-sm text-[#24333C] focus:outline-none focus:border-[#24333C] focus:ring-2 focus:ring-[#FFEEB3]/60 transition-colors disabled:bg-[#F8FAFC] disabled:cursor-not-allowed';

export const enterpriseLabelClass =
  'block text-xs font-semibold uppercase tracking-wide text-[#526470] mb-1.5';

export const enterprisePrimaryButtonClass =
  'inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#F47321] hover:bg-[#D96218] text-white text-sm font-semibold transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer';

export const enterpriseSecondaryButtonClass =
  'inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-white hover:bg-[#F8FAFC] border border-[#DDE5EA] hover:border-[#24333C] text-[#24333C] text-sm font-semibold transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer';

export const enterpriseDangerButtonClass =
  'inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#C82828] hover:bg-[#A61E1E] text-white text-sm font-semibold transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer';

export type StatusVariant = 'success' | 'warning' | 'danger' | 'info' | 'neutral' | 'butter';

const STATUS_STYLES: Record<StatusVariant, string> = {
  success: 'bg-[#ECF7F3] text-[#0D7A52] border-[#B4D7CD]',
  warning: 'bg-[#FFEEB3] text-[#24333C] border-[#24333C]/20',
  butter: 'bg-[#FFEEB3] text-[#24333C] border-[#24333C]',
  danger: 'bg-[#FEF2F2] text-[#C82828] border-[#FECACA]',
  info: 'bg-[#EBF2F9] text-[#2F5E8E] border-[#8EA8C3]',
  neutral: 'bg-[#F8FAFC] text-[#526470] border-[#DDE5EA]',
};

export function StatusBadge({
  children,
  variant = 'neutral',
  className,
}: {
  children: React.ReactNode;
  variant?: StatusVariant;
  className?: string;
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border whitespace-nowrap',
        STATUS_STYLES[variant],
        className
      )}
    >
      {children}
    </span>
  );
}

export function PageHeader({
  title,
  subtitle,
  badge,
  actions,
  className,
}: {
  title: string;
  subtitle?: string;
  badge?: string;
  actions?: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        'flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-5 border-b border-[#DDE5EA]',
        className
      )}
    >
      <div className="min-w-0">
        {badge ? (
          <span className="inline-flex items-center px-2.5 py-0.5 mb-2 rounded-full text-[11px] font-bold uppercase tracking-wider bg-[#FFEEB3] text-[#24333C] border border-[#24333C]/20">
            {badge}
          </span>
        ) : null}
        <h1 className="text-2xl font-bold text-[#24333C] tracking-tight truncate">{title}</h1>
        {subtitle ? <p className="text-sm text-[#526470] mt-1">{subtitle}</p> : null}
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-2.5 shrink-0">{actions}</div> : null}
    </div>
  );
}

export interface KpiItem {
  label: string;
  value: string | number;
  hint?: string;
  icon?: React.ReactNode;
  tone?: 'orange' | 'mint' | 'blue' | 'butter' | 'danger' | 'neutral';
}

const KPI_ICON_TONES: Record<NonNullable<KpiItem['tone']>, string> = {
  orange: 'bg-[#FFF3EC] text-[#F47321] border-[#F47321]/30',
  mint: 'bg-[#ECF7F3] text-[#0D7A52] border-[#B4D7CD]',
  blue: 'bg-[#EBF2F9] text-[#2F5E8E] border-[#8EA8C3]',
  butter: 'bg-[#FFEEB3] text-[#24333C] border-[#24333C]/25',
  danger: 'bg-[#FEF2F2] text-[#C82828] border-[#FECACA]',
  neutral: 'bg-[#F8FAFC] text-[#526470] border-[#DDE5EA]',
};

export function KpiStrip({ items, className }: { items: KpiItem[]; className?: string }) {
  return (
    <div className={cn('grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4', className)}>
      {items.map((item) => (
        <div
          key={item.label}
          className="bg-white border border-[#DDE5EA] rounded-2xl p-5 flex flex-col justify-between gap-3 hover:border-[#24333C]/40 transition-colors"
        >
          <div className="flex items-start justify-between gap-3">
            <span className="text-xs font-bold uppercase tracking-wider text-[#526470]">
              {item.label}
            </span>
            {item.icon ? (
              <div
                className={cn(
                  'h-9 w-9 rounded-xl border flex items-center justify-center shrink-0',
                  KPI_ICON_TONES[item.tone || 'neutral']
                )}
              >
                {item.icon}
              </div>
            ) : null}
          </div>
          <div>
            <div className="text-2xl font-bold text-[#24333C] tabular-nums tracking-tight">
              {item.value}
            </div>
            {item.hint ? <p className="text-xs text-[#526470] mt-1">{item.hint}</p> : null}
          </div>
        </div>
      ))}
    </div>
  );
}

export interface ToolbarTab {
  key: string;
  label: string;
  count?: number;
}

export function DataToolbar({
  searchValue,
  onSearchChange,
  searchPlaceholder = 'Cari data...',
  tabs,
  activeTab,
  onTabChange,
  selectedCount = 0,
  onClearSelection,
  bulkActions,
  rightActions,
  className,
}: {
  searchValue?: string;
  onSearchChange?: (val: string) => void;
  searchPlaceholder?: string;
  tabs?: ToolbarTab[];
  activeTab?: string;
  onTabChange?: (key: string) => void;
  selectedCount?: number;
  onClearSelection?: () => void;
  bulkActions?: React.ReactNode;
  rightActions?: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        'bg-white border border-[#DDE5EA] rounded-2xl p-4 flex flex-col gap-3',
        className
      )}
    >
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
        <div className="flex flex-col sm:flex-row sm:items-center gap-3 flex-1 min-w-0">
          {onSearchChange ? (
            <div className="relative w-full sm:w-72 shrink-0">
              <Search className="w-4 h-4 text-[#8EA8C3] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchValue || ''}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder={searchPlaceholder}
                className="w-full pl-9 pr-3 py-2 rounded-xl border border-[#DDE5EA] bg-[#F8FAFC] text-sm text-[#24333C] placeholder:text-[#8EA8C3] focus:outline-none focus:border-[#24333C] focus:bg-white transition-colors"
              />
            </div>
          ) : null}

          {tabs && tabs.length > 0 && onTabChange ? (
            <div className="flex flex-wrap items-center gap-1.5">
              {tabs.map((tab) => {
                const isActive = activeTab === tab.key;
                return (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => onTabChange(tab.key)}
                    className={cn(
                      'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer',
                      isActive
                        ? 'bg-[#24333C] text-white border-[#24333C]'
                        : 'bg-[#F8FAFC] text-[#526470] border-[#DDE5EA] hover:border-[#24333C] hover:text-[#24333C]'
                    )}
                  >
                    <span>{tab.label}</span>
                    {typeof tab.count === 'number' ? (
                      <span
                        className={cn(
                          'px-1.5 py-0.2 rounded-full text-[10px] font-bold',
                          isActive ? 'bg-white/20 text-white' : 'bg-[#DDE5EA]/60 text-[#24333C]'
                        )}
                      >
                        {tab.count}
                      </span>
                    ) : null}
                  </button>
                );
              })}
            </div>
          ) : null}
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {selectedCount > 0 ? (
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[#FFEEB3] border border-[#24333C] text-xs font-semibold text-[#24333C]">
              <Check className="w-3.5 h-3.5" />
              <span>{selectedCount} dipilih</span>
              {bulkActions}
              {onClearSelection ? (
                <button
                  type="button"
                  onClick={onClearSelection}
                  className="ml-1 text-[#24333C]/70 hover:text-[#24333C] cursor-pointer"
                  aria-label="Bersihkan pilihan"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              ) : null}
            </div>
          ) : null}
          {rightActions}
        </div>
      </div>
    </div>
  );
}

export function DataTableShell({
  children,
  loading = false,
  isEmpty = false,
  emptyTitle = 'Belum ada data',
  emptyDescription = 'Data akan muncul di sini setelah tersedia atau sesuai filter Anda.',
  emptyAction,
  footer,
  className,
}: {
  children: React.ReactNode;
  loading?: boolean;
  isEmpty?: boolean;
  emptyTitle?: string;
  emptyDescription?: string;
  emptyAction?: React.ReactNode;
  footer?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn('bg-white border border-[#DDE5EA] rounded-2xl overflow-hidden', className)}>
      {loading ? (
        <div className="p-8 space-y-3">
          {[1, 2, 3, 4].map((row) => (
            <div key={row} className="h-12 bg-[#F8FAFC] border border-[#DDE5EA]/60 rounded-xl animate-pulse" />
          ))}
        </div>
      ) : isEmpty ? (
        <div className="px-6 py-12 text-center flex flex-col items-center justify-center gap-3">
          <div className="h-12 w-12 rounded-2xl bg-[#F8FAFC] border border-[#DDE5EA] flex items-center justify-center text-[#8EA8C3]">
            <Inbox className="w-6 h-6" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-[#24333C]">{emptyTitle}</h3>
            <p className="text-xs text-[#526470] mt-1 max-w-md mx-auto">{emptyDescription}</p>
          </div>
          {emptyAction}
        </div>
      ) : (
        <div className="overflow-x-auto">{children}</div>
      )}
      {footer}
    </div>
  );
}

export function PaginationFooter({
  page,
  totalPages,
  totalItems,
  pageSize,
  onPageChange,
}: {
  page: number;
  totalPages: number;
  totalItems: number;
  pageSize?: number;
  onPageChange: (nextPage: number) => void;
}) {
  const safeTotalPages = Math.max(1, totalPages || 1);
  const start = totalItems === 0 ? 0 : pageSize ? (page - 1) * pageSize + 1 : 1;
  const end = pageSize ? Math.min(page * pageSize, totalItems) : totalItems;

  return (
    <div className="px-5 py-3.5 border-t border-[#DDE5EA] bg-[#F8FAFC] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-xs text-[#526470]">
      <span>
        Menampilkan <strong className="text-[#24333C]">{start}</strong>–
        <strong className="text-[#24333C]">{end}</strong> dari{' '}
        <strong className="text-[#24333C]">{totalItems}</strong> entri
      </span>
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => onPageChange(Math.max(1, page - 1))}
          disabled={page <= 1}
          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white border border-[#DDE5EA] text-[#24333C] font-semibold hover:border-[#24333C] disabled:opacity-45 disabled:cursor-not-allowed transition-colors cursor-pointer"
        >
          <ChevronLeft className="w-3.5 h-3.5" />
          <span>Sebelumnya</span>
        </button>
        <span className="px-2.5 py-1 rounded-lg bg-white border border-[#DDE5EA] font-bold text-[#24333C] tabular-nums">
          {page} / {safeTotalPages}
        </span>
        <button
          type="button"
          onClick={() => onPageChange(Math.min(safeTotalPages, page + 1))}
          disabled={page >= safeTotalPages}
          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white border border-[#DDE5EA] text-[#24333C] font-semibold hover:border-[#24333C] disabled:opacity-45 disabled:cursor-not-allowed transition-colors cursor-pointer"
        >
          <span>Berikutnya</span>
          <ChevronRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}

export function TogglePill({
  checked,
  onChange,
  disabled = false,
  label,
}: {
  checked: boolean;
  onChange: () => void;
  disabled?: boolean;
  label?: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label || 'Toggle status'}
      disabled={disabled}
      onClick={onChange}
      className={cn(
        'relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border transition-colors focus:outline-none focus:ring-2 focus:ring-[#FFEEB3] disabled:opacity-50 disabled:cursor-not-allowed',
        checked ? 'bg-[#0D7A52] border-[#0D7A52]' : 'bg-[#DDE5EA] border-[#CBD5E1]'
      )}
    >
      <span
        className={cn(
          'pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-sm transition-transform',
          checked ? 'translate-x-5' : 'translate-x-0'
        )}
      />
    </button>
  );
}

const MODAL_WIDTHS = {
  sm: 'max-w-md',
  md: 'max-w-lg',
  lg: 'max-w-2xl',
  xl: 'max-w-4xl',
};

export function CrudModal({
  open,
  onClose,
  title,
  subtitle,
  badge,
  children,
  footer,
  primaryLabel = 'Simpan Perubahan',
  secondaryLabel = 'Batal',
  onPrimary,
  primaryVariant = 'primary',
  primaryLoading = false,
  primaryDisabled = false,
  size = 'md',
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  badge?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  primaryLabel?: string;
  secondaryLabel?: string;
  onPrimary?: () => void;
  primaryVariant?: 'primary' | 'danger';
  primaryLoading?: boolean;
  primaryDisabled?: boolean;
  size?: 'sm' | 'md' | 'lg' | 'xl';
}) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#24333C]/50 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className={cn(
          'w-full max-h-[90vh] flex flex-col bg-white border border-[#DDE5EA] rounded-2xl shadow-2xl overflow-hidden',
          MODAL_WIDTHS[size]
        )}
      >
        <div className="p-6 pb-4 border-b border-[#DDE5EA] flex items-start justify-between gap-4">
          <div className="min-w-0">
            {badge ? (
              <span className="inline-flex items-center px-2.5 py-0.5 mb-2 rounded-full text-[11px] font-bold uppercase tracking-wider bg-[#FFEEB3] text-[#24333C] border border-[#24333C]/20">
                {badge}
              </span>
            ) : null}
            <h2 className="text-lg font-bold text-[#24333C] leading-snug">{title}</h2>
            {subtitle ? <p className="text-xs text-[#526470] mt-1">{subtitle}</p> : null}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#DDE5EA] bg-[#F8FAFC] text-xs font-semibold text-[#526470] hover:text-[#24333C] hover:border-[#24333C] transition-colors shrink-0 cursor-pointer"
          >
            <span>Tutup</span>
            <X className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto space-y-4">{children}</div>

        {footer !== undefined ? (
          footer ? (
            <div className="p-6 pt-4 border-t border-[#DDE5EA] bg-[#F8FAFC]">{footer}</div>
          ) : null
        ) : onPrimary ? (
          <div className="p-6 pt-4 border-t border-[#DDE5EA] bg-[#F8FAFC] grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={onClose}
              disabled={primaryLoading}
              className={cn(enterpriseSecondaryButtonClass, 'w-full')}
            >
              {secondaryLabel}
            </button>
            <button
              type="button"
              onClick={onPrimary}
              disabled={primaryLoading || primaryDisabled}
              className={cn(
                primaryVariant === 'danger' ? enterpriseDangerButtonClass : enterprisePrimaryButtonClass,
                'w-full'
              )}
            >
              {primaryLoading ? 'Memproses...' : primaryLabel}
            </button>
          </div>
        ) : null}
      </div>
    </div>
  );
}

