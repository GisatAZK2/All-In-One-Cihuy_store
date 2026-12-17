import { Link } from 'react-router-dom';
import { Wallet, Lock, CreditCard, DollarSign, X, Eye, Download, FileSpreadsheet } from 'lucide-react';
import { showSuccess, showError, showConfirm } from '../../../ui/SwetAlert';
import { translations } from '../../../translations/FinanceTranslate';
import PasswordInput from '@/components/PasswordInput';
import {
  handlePinSubmit,
  handleRequestPin,
  handleWithdrawSubmit,
  formatDate,
  formatCurrency,
} from '../../../utils/FinanceUtils';
import useFinance from '../../../hooks/Finance/useFinance';
import {
  CrudModal,
  KpiStrip,
  PageHeader,
  StatusBadge,
  enterpriseInputClass,
  enterpriseLabelClass,
  enterprisePrimaryButtonClass,
  enterpriseSecondaryButtonClass,
} from '@/components/ui/enterprise-kit';

const Finance = () => {
  const {
    currentLanguage,
    balance,
    setBalance,
    transactions,
    withdrawals,
    setWithdrawals,
    loading,
    pin,
    setPin,
    oldPin,
    setOldPin,
    showPinModal,
    setShowPinModal,
    showWithdrawModal,
    setShowWithdrawModal,
    withdrawForm,
    setWithdrawForm,
    fieldErrors,
    setFieldErrors,
    error,
    handleInputChange,
    sellerId,
    isSettingPin,
    setIsSettingPin,
    isViewingPin,
    setIsViewingPin,
    isWithdrawing,
    setIsWithdrawing,
  } = useFinance();

  const downloadBookkeeping = async (format: 'csv' | 'pdf') => {
    try {
      const APP_URL = process.env.NEXT_PUBLIC_API_URL || '';
      const API_KEY = process.env.NEXT_PUBLIC_API_KEY || '';
      const token = localStorage.getItem('seller_token') || localStorage.getItem('token') || '';
      const res = await fetch(`${APP_URL}/seller/V1/payment/bookkeeping/export?format=${format}`, {
        headers: {
          'x-api-key': API_KEY,
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        credentials: 'include',
      });
      if (!res.ok) throw new Error('Gagal mengekspor laporan pembukuan');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `pembukuan-umkm.${format}`;
      a.click();
      URL.revokeObjectURL(url);
      showSuccess(`Laporan pembukuan ${format.toUpperCase()} berhasil diunduh`);
    } catch (err: any) {
      showError(err.message || 'Gagal mengunduh laporan');
    }
  };

  if (error) {
    return (
      <div className="bg-[#FEF2F2] border border-[#FECACA] text-[#C82828] rounded-2xl p-8 text-center space-y-3 max-w-lg mx-auto">
        <X className="h-8 w-8 mx-auto" />
        <h3 className="text-base font-bold">{translations[currentLanguage].noData}</h3>
        <p className="text-xs">{error}</p>
        <Link to="/login" className={enterprisePrimaryButtonClass}>
          {translations[currentLanguage].retry}
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        badge="KEUANGAN & AKUN"
        title={translations[currentLanguage].title}
        subtitle={translations[currentLanguage].subtitle}
        actions={
          <>
            <button
              type="button"
              onClick={() => downloadBookkeeping('csv')}
              className={enterpriseSecondaryButtonClass}
            >
              <FileSpreadsheet className="w-4 h-4 text-[#0D7A52]" />
              <span>Export CSV</span>
            </button>
            <button
              type="button"
              onClick={() => downloadBookkeeping('pdf')}
              className={enterpriseSecondaryButtonClass}
            >
              <Download className="w-4 h-4 text-[#F47321]" />
              <span>Export PDF</span>
            </button>
            <button
              type="button"
              onClick={() => setShowPinModal(true)}
              className={enterpriseSecondaryButtonClass}
              disabled={isSettingPin}
            >
              <Lock className="w-4 h-4 text-[#24333C]" />
              <span>{translations[currentLanguage].setPin}</span>
            </button>
            <button
              type="button"
              onClick={() => setShowWithdrawModal(true)}
              disabled
              aria-describedby="withdrawal-provider-note"
              className={`${enterprisePrimaryButtonClass} cursor-not-allowed opacity-50`}
            >
              <DollarSign className="w-4 h-4" />
              <span>{translations[currentLanguage].withdraw}</span>
            </button>
          </>
        }
      />
      <p id="withdrawal-provider-note" className="-mt-4 text-xs text-[#526470]">
        Pembayaran pesanan memakai Midtrans. Transfer saldo ke rekening seller belum tersedia di integrasi ini.
      </p>

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((idx) => (
            <div key={idx} className="h-32 rounded-2xl bg-white border border-[#DDE5EA] animate-pulse" />
          ))}
        </div>
      ) : (
        <>
          <KpiStrip
            items={[
              {
                label: translations[currentLanguage].balanceTitle,
                value: formatCurrency(balance?.withdrawable || 0, currentLanguage),
                hint: 'Saldo tersedia dari pesanan',
                icon: <Wallet className="w-4 h-4" />,
                tone: 'mint',
              },
              {
                label: 'Dana Dalam Verifikasi',
                value: formatCurrency(balance?.escrow_held || 0, currentLanguage),
                hint: 'Pesanan masih dalam pengiriman',
                icon: <Lock className="w-4 h-4" />,
                tone: 'butter',
              },
              {
                label: 'Total Rilis Bersih',
                value: formatCurrency(balance?.released_net_total || 0, currentLanguage),
                hint: 'Akumulasi pendapatan bersih toko',
                icon: <DollarSign className="w-4 h-4" />,
                tone: 'orange',
              },
              {
                label: 'Riwayat Penarikan',
                value: withdrawals.length,
                hint: 'Permintaan pencairan tercatat',
                icon: <CreditCard className="w-4 h-4" />,
                tone: 'blue',
              },
            ]}
          />

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Transactions List */}
            <section className="bg-white border border-[#DDE5EA] rounded-2xl overflow-hidden flex flex-col">
              <div className="px-5 py-4 border-b border-[#DDE5EA] bg-[#F8FAFC] flex items-center justify-between">
                <h2 className="text-sm font-bold text-[#24333C]">
                  {translations[currentLanguage].transactionsTitle} ({transactions.length})
                </h2>
              </div>
              <div className="p-4 space-y-2.5 max-h-[420px] overflow-y-auto">
                {transactions.length === 0 ? (
                  <div className="py-12 text-center space-y-2">
                    <Wallet className="w-8 h-8 text-[#8EA8C3] mx-auto" />
                    <p className="text-sm font-bold text-[#24333C]">
                      {translations[currentLanguage].noTransactions}
                    </p>
                    <p className="text-xs text-[#526470]">
                      {translations[currentLanguage].noTransactionsMessage}
                    </p>
                  </div>
                ) : (
                  transactions.map((transaction: any) => (
                    <div
                      key={transaction.id}
                      className="p-3.5 rounded-xl border border-[#DDE5EA] bg-[#F8FAFC] flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-[#24333C] truncate">
                          {transaction.metadata?.description || 'Transaksi Toko'}
                        </div>
                        <div className="text-[11px] text-[#526470] mt-0.5">
                          {formatDate(transaction.timestamp, currentLanguage)}
                        </div>
                      </div>
                      <div className="text-right shrink-0 space-y-1">
                        <div className="text-xs font-extrabold text-[#24333C] tabular-nums">
                          {formatCurrency(transaction.amount, currentLanguage)}
                        </div>
                        <StatusBadge
                          variant={transaction.type === 'income' || transaction.type === 'credit' ? 'success' : 'danger'}
                          className="text-[10px] py-0.5"
                        >
                          {transaction.type}
                        </StatusBadge>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </section>

            {/* Withdrawals List */}
            <section className="bg-white border border-[#DDE5EA] rounded-2xl overflow-hidden flex flex-col">
              <div className="px-5 py-4 border-b border-[#DDE5EA] bg-[#F8FAFC] flex items-center justify-between">
                <h2 className="text-sm font-bold text-[#24333C]">
                  {translations[currentLanguage].withdrawalsTitle} ({withdrawals.length})
                </h2>
              </div>
              <div className="p-4 space-y-2.5 max-h-[420px] overflow-y-auto">
                {withdrawals.length === 0 ? (
                  <div className="py-12 text-center space-y-2">
                    <CreditCard className="w-8 h-8 text-[#8EA8C3] mx-auto" />
                    <p className="text-sm font-bold text-[#24333C]">
                      {translations[currentLanguage].noWithdrawals}
                    </p>
                    <p className="text-xs text-[#526470]">
                      {translations[currentLanguage].noWithdrawalsMessage}
                    </p>
                  </div>
                ) : (
                  withdrawals.map((withdrawal: any) => (
                    <div
                      key={withdrawal.id}
                      className="p-3.5 rounded-xl border border-[#DDE5EA] bg-[#F8FAFC] flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-[#24333C] truncate">
                          {withdrawal.bank_info?.code || 'Bank'} —{' '}
                          {withdrawal.bank_info?.number || '-'}
                        </div>
                        <div className="text-[11px] text-[#526470] truncate mt-0.5">
                          {withdrawal.bank_info?.holder_name || '-'} •{' '}
                          {formatDate(withdrawal.created_at, currentLanguage)}
                        </div>
                      </div>
                      <div className="text-right shrink-0 space-y-1">
                        <div className="text-xs font-extrabold text-[#24333C] tabular-nums">
                          {formatCurrency(withdrawal.amount, currentLanguage)}
                        </div>
                        <StatusBadge
                          variant={
                            withdrawal.status === 'completed'
                              ? 'success'
                              : withdrawal.status === 'pending'
                                ? 'warning'
                                : 'danger'
                          }
                          className="text-[10px] py-0.5"
                        >
                          {withdrawal.status}
                        </StatusBadge>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </section>
          </div>
        </>
      )}

      {/* Set PIN Modal */}
      <CrudModal
        open={showPinModal}
        onClose={() => setShowPinModal(false)}
        badge="KEAMANAN PENARIKAN"
        title={translations[currentLanguage].setPin}
        subtitle="Atur atau perbarui PIN keamanan 6 digit untuk otorisasi penarikan saldo."
        footer={null}
      >
        <form
          className="space-y-4"
          onSubmit={(e) =>
            handlePinSubmit(
              e,
              oldPin,
              pin,
              setPin,
              setOldPin,
              setShowPinModal,
              setFieldErrors,
              showSuccess,
              showError,
              currentLanguage,
              sellerId,
              setIsSettingPin
            )
          }
        >
          <div>
            <label htmlFor="oldPin" className={enterpriseLabelClass}>
              {translations[currentLanguage].oldPin}
            </label>
            <PasswordInput
              id="oldPin"
              fieldLabel="PIN"
              value={oldPin}
              onChange={(e) => {
                setOldPin(e.target.value);
                setFieldErrors((prev: any) => ({ ...prev, oldPin: '' }));
              }}
              className={enterpriseInputClass}
              placeholder="123456"
              maxLength={6}
            />
            {fieldErrors.oldPin ? (
              <p className="mt-1 text-xs text-[#C82828]">{fieldErrors.oldPin}</p>
            ) : null}
          </div>

          <div>
            <label htmlFor="pin" className={enterpriseLabelClass}>
              {translations[currentLanguage].newPin}
            </label>
            <PasswordInput
              id="pin"
              fieldLabel="PIN"
              value={pin}
              onChange={(e) => {
                setPin(e.target.value);
                setFieldErrors((prev: any) => ({ ...prev, pin: '' }));
              }}
              className={enterpriseInputClass}
              placeholder="123456"
              maxLength={6}
            />
            {fieldErrors.pin ? (
              <p className="mt-1 text-xs text-[#C82828]">{fieldErrors.pin}</p>
            ) : null}
          </div>

          <button
            type="button"
            onClick={() =>
              handleRequestPin(sellerId, showSuccess, showError, currentLanguage, setIsViewingPin)
            }
            className={`${enterpriseSecondaryButtonClass} w-full`}
            disabled={isViewingPin}
          >
            <Eye className="w-4 h-4" />
            <span>
              {isViewingPin
                ? translations[currentLanguage].processing
                : translations[currentLanguage].viewPin}
            </span>
          </button>

          <div className="grid grid-cols-2 gap-3 pt-2 border-t border-[#DDE5EA]">
            <button
              type="button"
              onClick={() => setShowPinModal(false)}
              className={`${enterpriseSecondaryButtonClass} w-full`}
            >
              {translations[currentLanguage].cancel}
            </button>
            <button
              type="submit"
              disabled={isSettingPin}
              className={`${enterprisePrimaryButtonClass} w-full`}
            >
              {isSettingPin
                ? translations[currentLanguage].processing
                : translations[currentLanguage].submit}
            </button>
          </div>
        </form>
      </CrudModal>

      {/* Withdraw Modal */}
      <CrudModal
        open={showWithdrawModal}
        onClose={() => setShowWithdrawModal(false)}
        badge="PENARIKAN DANA"
        title={translations[currentLanguage].withdraw}
        subtitle="Dana dikirim ke rekening bank tujuan setelah verifikasi PIN."
        footer={null}
      >
        <form
          className="space-y-4"
          onSubmit={(e) =>
            handleWithdrawSubmit(
              e,
              withdrawForm,
              setWithdrawals,
              setBalance,
              setWithdrawForm,
              setShowWithdrawModal,
              setFieldErrors,
              showConfirm,
              showSuccess,
              showError,
              formatCurrency,
              currentLanguage,
              sellerId,
              setIsWithdrawing
            )
          }
        >
          <div>
            <label htmlFor="amount" className={enterpriseLabelClass}>
              {translations[currentLanguage].amount} (Min. Rp 10.000)
            </label>
            <input
              id="amount"
              type="number"
              name="amount"
              value={withdrawForm.amount}
              onChange={(e) => {
                if (/^\d*$/.test(e.target.value)) handleInputChange(e);
              }}
              className={enterpriseInputClass}
              placeholder="10000"
              min="10000"
              step="1"
            />
            {fieldErrors.amount ? (
              <p className="mt-1 text-xs text-[#C82828]">{fieldErrors.amount}</p>
            ) : null}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="bankCode" className={enterpriseLabelClass}>
                {translations[currentLanguage].bankCode}
              </label>
              <input
                id="bankCode"
                type="text"
                name="bankCode"
                value={withdrawForm.bankCode}
                onChange={handleInputChange}
                className={enterpriseInputClass}
                placeholder="BCA"
              />
              {fieldErrors.bankCode ? (
                <p className="mt-1 text-xs text-[#C82828]">{fieldErrors.bankCode}</p>
              ) : null}
            </div>
            <div>
              <label htmlFor="accountNumber" className={enterpriseLabelClass}>
                {translations[currentLanguage].accountNumber}
              </label>
              <input
                id="accountNumber"
                type="text"
                name="accountNumber"
                value={withdrawForm.accountNumber}
                onChange={handleInputChange}
                className={enterpriseInputClass}
                placeholder="1234567890"
              />
              {fieldErrors.accountNumber ? (
                <p className="mt-1 text-xs text-[#C82828]">{fieldErrors.accountNumber}</p>
              ) : null}
            </div>
          </div>

          <div>
            <label htmlFor="accountHolderName" className={enterpriseLabelClass}>
              {translations[currentLanguage].accountHolder}
            </label>
            <input
              id="accountHolderName"
              type="text"
              name="accountHolderName"
              value={withdrawForm.accountHolderName}
              onChange={handleInputChange}
              className={enterpriseInputClass}
              placeholder="Nama pemilik rekening"
            />
            {fieldErrors.accountHolderName ? (
              <p className="mt-1 text-xs text-[#C82828]">{fieldErrors.accountHolderName}</p>
            ) : null}
          </div>

          <div>
            <label htmlFor="pin-withdraw" className={enterpriseLabelClass}>
              {translations[currentLanguage].pin}
            </label>
            <PasswordInput
              id="pin-withdraw"
              fieldLabel="PIN"
              name="pin"
              value={withdrawForm.pin}
              onChange={handleInputChange}
              className={enterpriseInputClass}
              placeholder="123456"
              maxLength={6}
            />
            {fieldErrors.pin ? (
              <p className="mt-1 text-xs text-[#C82828]">{fieldErrors.pin}</p>
            ) : null}
          </div>

          <div className="grid grid-cols-2 gap-3 pt-2 border-t border-[#DDE5EA]">
            <button
              type="button"
              onClick={() => setShowWithdrawModal(false)}
              className={`${enterpriseSecondaryButtonClass} w-full`}
            >
              {translations[currentLanguage].cancel}
            </button>
            <button
              type="submit"
              disabled={isWithdrawing}
              className={`${enterprisePrimaryButtonClass} w-full`}
            >
              {isWithdrawing
                ? translations[currentLanguage].processing
                : translations[currentLanguage].submit}
            </button>
          </div>
        </form>
      </CrudModal>
    </div>
  );
};

export default Finance;
