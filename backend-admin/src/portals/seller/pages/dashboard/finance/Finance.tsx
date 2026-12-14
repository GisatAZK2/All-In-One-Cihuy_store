import { Link } from 'react-router-dom';
import { Wallet, Lock, CreditCard, DollarSign, X, Eye } from 'lucide-react';
import { showSuccess, showError, showConfirm } from '../../../ui/SwetAlert';
import { translations } from '../../../translations/FinanceTranslate';
import {
  handlePinSubmit,
  handleRequestPin,
  handleWithdrawSubmit,
  formatDate,
  formatCurrency,
  getThemeClasses,
} from '../../../utils/FinanceUtils';
import useFinance from '../../../hooks/Finance/useFinance';

const Finance = () => {
  const {
    currentLanguage,
    currentTheme,
    balance,
    setBalance,
    transactions,
    setTransactions,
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

  // Handle error state
  if (error) {
    return (
      <div className={`min-h-screen flex items-center justify-center ${getThemeClasses(currentTheme, 'background')} p-4`}>
        <div className={`rounded-lg shadow p-6 max-w-md w-full text-center ${getThemeClasses(currentTheme, 'card')}`}>
          <div className={`p-3 rounded-full w-16 h-16 flex items-center justify-center mx-auto mb-4 ${getThemeClasses(currentTheme, 'background')}`}>
            <X className={`h-8 w-8 ${getThemeClasses(currentTheme, 'text-muted')}`} />
          </div>
          <h3 className={`text-xl font-bold ${getThemeClasses(currentTheme, 'text-primary')} mb-2`}>
            {translations[currentLanguage].noData}
          </h3>
          <p className={`text-sm ${getThemeClasses(currentTheme, 'text-secondary')} mb-6`}>
            {error}
          </p>
          <Link
            to="/login"
            className={`inline-flex items-center gap-2 px-6 py-2 rounded-lg font-medium transition-colors ${getThemeClasses(currentTheme, 'button-secondary')}`}
          >
            {translations[currentLanguage].retry}
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className={`min-h-screen ${getThemeClasses(currentTheme, 'background')} p-4 sm:p-6 lg:p-8 transition-colors duration-300`}>
      {/* Header */}
      <div className={`shadow-sm rounded-lg ${getThemeClasses(currentTheme, 'card')}`}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h1 className={`text-2xl font-bold ${getThemeClasses(currentTheme, 'text-primary')}`}>
                {translations[currentLanguage].title}
              </h1>
              <p className={`text-sm ${getThemeClasses(currentTheme, 'text-secondary')} mt-1`}>
                {translations[currentLanguage].subtitle}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Balance and Actions */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {loading ? (
          // Display loading spinner during data fetch
          <div className="flex justify-center py-12">
            <div className={`animate-spin h-12 w-12 border-4 ${getThemeClasses(currentTheme, 'spinner')} rounded-full shadow-sm`}></div>
          </div>
        ) : (
          <>
            <div className={`rounded-lg shadow-sm border p-6 mb-6 ${getThemeClasses(currentTheme, 'card')}`}>
              <h2 className={`text-xl font-semibold mb-4 ${getThemeClasses(currentTheme, 'text-primary')}`}>
                {translations[currentLanguage].balanceTitle}
              </h2>
              <p className="text-2xl font-bold text-green-600">{formatCurrency(balance?.withdrawable || 0, currentLanguage)}</p>
              <div className="mt-4 flex space-x-4">
                {/* Set PIN button with loading indicator */}
                <button
                  onClick={() => setShowPinModal(true)}
                  className={`flex items-center px-4 py-2 rounded-lg font-semibold transition-colors ${getThemeClasses(currentTheme, 'button-primary')} ${isSettingPin ? 'opacity-50 cursor-not-allowed' : ''}`}
                  disabled={isSettingPin}
                  aria-label={translations[currentLanguage].setPin}
                >
                  {isSettingPin ? (
                    <>
                      <div className={`animate-spin h-6 w-6 border-2 ${getThemeClasses(currentTheme, 'spinner')} rounded-full mr-2 shadow-sm`}></div>
                      {translations[currentLanguage].processing}
                    </>
                  ) : (
                    <>
                      <Lock className="h-5 w-5 mr-2" />
                      {translations[currentLanguage].setPin}
                    </>
                  )}
                </button>
                {/* Withdraw button with loading indicator */}
                <button
                  onClick={() => setShowWithdrawModal(true)}
                  className={`flex items-center px-4 py-2 rounded-lg font-semibold transition-colors ${getThemeClasses(currentTheme, 'button-withdraw')} ${balance?.withdrawable <= 0 || isWithdrawing ? 'opacity-50 cursor-not-allowed' : ''}`}
                  disabled={balance?.withdrawable <= 0 || isWithdrawing}
                  aria-label={translations[currentLanguage].withdraw}
                >
                  {isWithdrawing ? (
                    <>
                      <div className={`animate-spin h-6 w-6 border-2 ${getThemeClasses(currentTheme, 'spinner')} rounded-full mr-2 shadow-sm`}></div>
                      {translations[currentLanguage].processing}
                    </>
                  ) : (
                    <>
                      <DollarSign className="h-5 w-5 mr-2" />
                      {translations[currentLanguage].withdraw}
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Transactions List */}
            <div className="mb-6">
              <h2 className={`text-xl font-semibold mb-4 ${getThemeClasses(currentTheme, 'text-primary')}`}>
                {translations[currentLanguage].transactionsTitle}
              </h2>
              {transactions.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
                  {transactions.map((transaction) => (
                    <div
                      key={transaction.id}
                      className={`rounded-lg shadow-sm border p-4 sm:p-5 hover:shadow-md transition-shadow ${getThemeClasses(currentTheme, 'card')}`}
                    >
                      <div className="flex items-center justify-between mb-3">
 <h3
  className={`text-base sm:text-lg font-semibold ${
    currentTheme === 'dark'
      ? 'text-white bg-gray-800'
      : 'text-black bg-white border-gray-200'
  }`}
>
  {transaction.metadata?.description || 'Transaction'}
</h3>

                        <span
                          className={`px-2 py-1 text-xs font-medium rounded-full ${
                            transaction.type === 'income'
                              ? 'bg-green-100 text-green-800'
                              : 'bg-red-100 text-red-800'
                          }`}
                        >
                          {transaction.type}
                        </span>
                      </div>
                      <p className={`text-xs sm:text-sm ${getThemeClasses(currentTheme, 'text-secondary')} mb-3`}>
                        {translations[currentLanguage].amount}: {formatCurrency(transaction.amount, currentLanguage)}
                      </p>
                      <p className={`text-xs sm:text-sm ${getThemeClasses(currentTheme, 'text-muted')} mb-3`}>
                        {formatDate(transaction.timestamp, currentLanguage)}
                      </p>
                    </div>
                  ))}
                </div>
              ) : (
                // Display message for no transactions
                <div className={`rounded-lg shadow-sm border p-6 text-center ${getThemeClasses(currentTheme, 'card')}`}>
                  <div className={`mx-auto flex items-center justify-center h-10 w-10 sm:h-12 sm:w-12 rounded-full ${getThemeClasses(currentTheme, 'background')}`}>
                    <Wallet className={`h-5 w-5 sm:h-6 sm:w-6 ${getThemeClasses(currentTheme, 'text-muted')}`} />
                  </div>
                  <h3 className={`text-base sm:text-lg font-medium mb-1 ${getThemeClasses(currentTheme, 'text-primary')}`}>
                    {translations[currentLanguage].noTransactions}
                  </h3>
                  <p className={`text-xs sm:text-sm ${getThemeClasses(currentTheme, 'text-secondary')} mb-4 sm:mb-6`}>
                    {translations[currentLanguage].noTransactionsMessage}
                  </p>
                </div>
              )}
            </div>

            {/* Withdrawals List */}
            <div>
              <h2 className={`text-xl font-semibold mb-4 ${getThemeClasses(currentTheme, 'text-primary')}`}>
                {translations[currentLanguage].withdrawalsTitle}
              </h2>
              {withdrawals.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
                  {withdrawals.map((withdrawal) => (
                    <div
                      key={withdrawal.id}
                      className={`rounded-lg shadow-sm border p-4 sm:p-5 hover:shadow-md transition-shadow ${getThemeClasses(currentTheme, 'card')}`}
                    >
                      <div className="flex items-center justify-between mb-3">
                        <h3 className="text-base sm:text-lg font-semibold">
                          {(withdrawal.bank_info?.code || 'Unknown Bank')} - {(withdrawal.bank_info?.number || 'Unknown Number')}
                        </h3>
                        <span
                          className={`px-2 py-1 text-xs font-medium rounded-full ${
                            withdrawal.status === 'completed'
                              ? 'bg-green-100 text-green-800'
                              : withdrawal.status === 'pending'
                              ? 'bg-yellow-100 text-yellow-800'
                              : 'bg-red-100 text-red-800'
                          }`}
                        >
                          {withdrawal.status}
                        </span>
                      </div>
                      <p className={`text-xs sm:text-sm ${getThemeClasses(currentTheme, 'text-secondary')} mb-3`}>
                        {translations[currentLanguage].amount}: {formatCurrency(withdrawal.amount, currentLanguage)}
                      </p>
                      <p className={`text-xs sm:text-sm ${getThemeClasses(currentTheme, 'text-secondary')} mb-3`}>
                        {translations[currentLanguage].accountHolder}: {withdrawal.bank_info?.holder_name || 'Unknown Holder'}
                      </p>
                      <p className={`text-xs sm:text-sm ${getThemeClasses(currentTheme, 'text-muted')} mb-3`}>
                        {formatDate(withdrawal.created_at, currentLanguage)}
                      </p>
                    </div>
                  ))}
                </div>
              ) : (
                // Display message for no withdrawals
                <div className={`rounded-lg shadow-sm border p-6 text-center ${getThemeClasses(currentTheme, 'card')}`}>
                  <div className={`mx-auto flex items-center justify-center h-10 w-10 sm:h-12 sm:w-12 rounded-full ${getThemeClasses(currentTheme, 'background')}`}>
                    <Wallet className={`h-5 w-5 sm:h-6 sm:w-6 ${getThemeClasses(currentTheme, 'text-muted')}`} />
                  </div>
                  <h3 className={`text-base sm:text-lg font-medium mb-1 ${getThemeClasses(currentTheme, 'text-primary')}`}>
                    {translations[currentLanguage].noWithdrawals}
                  </h3>
                  <p className={`text-xs sm:text-sm ${getThemeClasses(currentTheme, 'text-secondary')} mb-4 sm:mb-6`}>
                    {translations[currentLanguage].noWithdrawalsMessage}
                  </p>
                </div>
              )}
            </div>
          </>
        )}
      </div>

      {/* Set PIN Modal */}
      {showPinModal && (
        <div className="fixed inset-0 backdrop-blur-md flex items-center justify-center z-50">
          <div className={`rounded-lg p-6 w-full max-w-md ${getThemeClasses(currentTheme, 'modal')}`}>
            <h2 className="text-xl font-semibold mb-4">{translations[currentLanguage].setPin}</h2>
            <form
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
              <div className="mb-4">
                <label htmlFor="oldPin" className="block text-sm font-medium">
                  {translations[currentLanguage].oldPin}
                </label>
                <div className="relative mt-1">
                  <Lock
                    size={20}
                    className={`absolute left-3 top-2.5 ${getThemeClasses(currentTheme, 'text-muted')}`}
                  />
                  <input
                    id="oldPin"
                    type="password"
                    value={oldPin}
                    onChange={(e) => {
                      setOldPin(e.target.value);
                      setFieldErrors((prev) => ({ ...prev, oldPin: '' }));
                    }}
                    className={`w-full pl-10 pr-3 py-2 border rounded-lg focus:ring-2 focus:ring-yellow-400 focus:border-yellow-400 ${getThemeClasses(currentTheme, 'modal')}`}
                    placeholder="123456"
                    maxLength={6}
                    aria-label={translations[currentLanguage].oldPin}
                  />
                  {fieldErrors.oldPin && (
                    <p className="mt-1 text-xs text-red-500">{fieldErrors.oldPin}</p>
                  )}
                </div>
              </div>
              <div className="mb-4">
                <label htmlFor="pin" className="block text-sm font-medium">
                  {translations[currentLanguage].newPin}
                </label>
                <div className="relative mt-1">
                  <Lock
                    size={20}
                    className={`absolute left-3 top-2.5 ${getThemeClasses(currentTheme, 'text-muted')}`}
                  />
                  <input
                    id="pin"
                    type="password"
                    value={pin}
                    onChange={(e) => {
                      setPin(e.target.value);
                      setFieldErrors((prev) => ({ ...prev, pin: '' }));
                    }}
                    className={`w-full pl-10 pr-3 py-2 border rounded-lg focus:ring-2 focus:ring-yellow-400 focus:border-yellow-400 ${getThemeClasses(currentTheme, 'modal')}`}
                    placeholder="123456"
                    maxLength={6}
                    aria-label={translations[currentLanguage].newPin}
                  />
                  {fieldErrors.pin && (
                    <p className="mt-1 text-xs text-red-500">{fieldErrors.pin}</p>
                  )}
                </div>
              </div>
              <div className="flex justify-between mb-4">
                {/* View PIN button with loading indicator */}
                <button
                  type="button"
                  onClick={() => handleRequestPin(sellerId, showSuccess, showError, currentLanguage, setIsViewingPin)}
                  className={`flex items-center px-4 py-2 rounded-lg font-semibold transition-colors ${getThemeClasses(currentTheme, 'button-primary')} ${isViewingPin ? 'opacity-50 cursor-not-allowed' : ''}`}
                  disabled={isViewingPin}
                >
                  {isViewingPin ? (
                    <>
                      <div className={`animate-spin h-6 w-6 border-2 ${getThemeClasses(currentTheme, 'spinner')} rounded-full mr-2 shadow-sm`}></div>
                      {translations[currentLanguage].processing}
                    </>
                  ) : (
                    <>
                      <Eye className="h-5 w-5 mr-2" />
                      {translations[currentLanguage].viewPin}
                    </>
                  )}
                </button>
              </div>
              <div className="flex justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setShowPinModal(false)}
                  className={`font-semibold py-2 px-4 rounded-lg ${getThemeClasses(currentTheme, 'button-secondary')}`}
                >
                  {translations[currentLanguage].cancel}
                </button>
                {/* Submit button for Set PIN with loading indicator */}
                <button
                  type="submit"
                  className={`font-semibold py-2 px-4 rounded-lg ${getThemeClasses(currentTheme, 'button-primary')} ${isSettingPin ? 'opacity-50 cursor-not-allowed' : ''}`}
                  disabled={isSettingPin}
                >
                  {isSettingPin ? (
                    <>
                      <div className={`animate-spin h-6 w-6 border-2 ${getThemeClasses(currentTheme, 'spinner')} rounded-full mr-2 shadow-sm`}></div>
                      {translations[currentLanguage].processing}
                    </>
                  ) : (
                    translations[currentLanguage].submit
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Withdraw Modal */}
      {showWithdrawModal && (
        <div className="fixed inset-0 backdrop-blur-md flex items-center justify-center z-50">
          <div className={`rounded-lg p-6 w-full max-w-md ${getThemeClasses(currentTheme, 'modal')}`}>
            <h2 className="text-xl font-semibold mb-4">{translations[currentLanguage].withdraw}</h2>
            <form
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
              <div className="space-y-4">
                <div>
                  <label htmlFor="amount" className="block text-sm font-medium">
                    {translations[currentLanguage].amount}
                  </label>
                  <div className="relative mt-1">
                    <DollarSign
                      size={20}
                      className={`absolute left-3 top-2.5 ${getThemeClasses(currentTheme, 'text-muted')}`}
                    />
                    <input
                      id="amount"
                      type="number"
                      name="amount"
                      value={withdrawForm.amount}
                      onChange={(e) => {
                        const value = e.target.value;
                        // Only allow digits (no decimals for IDR)
                        if (/^\d*$/.test(value)) {
                          handleInputChange(e);
                        }
                      }}
                      className={`w-full pl-10 pr-3 py-2 border rounded-lg focus:ring-2 focus:ring-yellow-400 focus:border-yellow-400 ${getThemeClasses(currentTheme, 'modal')}`}
                      placeholder="10000"
                      min="10000"
                      step="1"
                      aria-label={translations[currentLanguage].amount}
                    />
                    <p className="mt-1 text-xs text-gray-500">
                      Minimum: Rp 10.000
                    </p>
                    {fieldErrors.amount && (
                      <p className="mt-1 text-xs text-red-500">{fieldErrors.amount}</p>
                    )}
                  </div>
                </div>
                <div>
                  <label htmlFor="bankCode" className="block text-sm font-medium">
                    {translations[currentLanguage].bankCode}
                  </label>
                  <div className="relative mt-1">
                    <CreditCard
                      size={20}
                      className={`absolute left-3 top-2.5 ${getThemeClasses(currentTheme, 'text-muted')}`}
                    />
                    <input
                      id="bankCode"
                      type="text"
                      name="bankCode"
                      value={withdrawForm.bankCode}
                      onChange={handleInputChange}
                      className={`w-full pl-10 pr-3 py-2 border rounded-lg focus:ring-2 focus:ring-yellow-400 focus:border-yellow-400 ${getThemeClasses(currentTheme, 'modal')}`}
                      placeholder="BCA"
                      aria-label={translations[currentLanguage].bankCode}
                    />
                    {fieldErrors.bankCode && (
                      <p className="mt-1 text-xs text-red-500">{fieldErrors.bankCode}</p>
                    )}
                  </div>
                </div>
                <div>
                  <label htmlFor="accountNumber" className="block text-sm font-medium">
                    {translations[currentLanguage].accountNumber}
                  </label>
                  <div className="relative mt-1">
                    <CreditCard
                      size={20}
                      className={`absolute left-3 top-2.5 ${getThemeClasses(currentTheme, 'text-muted')}`}
                    />
                    <input
                      id="accountNumber"
                      type="text"
                      name="accountNumber"
                      value={withdrawForm.accountNumber}
                      onChange={handleInputChange}
                      className={`w-full pl-10 pr-3 py-2 border rounded-lg focus:ring-2 focus:ring-yellow-400 focus:border-yellow-400 ${getThemeClasses(currentTheme, 'modal')}`}
                      placeholder="1234567890"
                      aria-label={translations[currentLanguage].accountNumber}
                    />
                    {fieldErrors.accountNumber && (
                      <p className="mt-1 text-xs text-red-500">{fieldErrors.accountNumber}</p>
                    )}
                  </div>
                </div>
                <div>
                  <label htmlFor="accountHolderName" className="block text-sm font-medium">
                    {translations[currentLanguage].accountHolder}
                  </label>
                  <div className="relative mt-1">
                    <CreditCard
                      size={20}
                      className={`absolute left-3 top-2.5 ${getThemeClasses(currentTheme, 'text-muted')}`}
                    />
                    <input
                      id="accountHolderName"
                      type="text"
                      name="accountHolderName"
                      value={withdrawForm.accountHolderName}
                      onChange={handleInputChange}
                      className={`w-full pl-10 pr-3 py-2 border rounded-lg focus:ring-2 focus:ring-yellow-400 focus:border-yellow-400 ${getThemeClasses(currentTheme, 'modal')}`}
                      placeholder="lorem ipsum"
                      aria-label={translations[currentLanguage].accountHolder}
                    />
                    {fieldErrors.accountHolderName && (
                      <p className="mt-1 text-xs text-red-500">{fieldErrors.accountHolderName}</p>
                    )}
                  </div>
                </div>
                <div>
                  <label htmlFor="pin" className="block text-sm font-medium">
                    {translations[currentLanguage].pin}
                  </label>
                  <div className="relative mt-1">
                    <Lock
                      size={20}
                      className={`absolute left-3 top-1/2 transform -translate-y-1/2 ${getThemeClasses(currentTheme, 'text-muted')}`}
                    />
                    <input
                      id="pin"
                      type="password"
                      name="pin"
                      value={withdrawForm.pin}
                      onChange={handleInputChange}
                      className={`w-full pl-10 pr-3 py-2 border rounded-lg focus:ring-2 focus:ring-yellow-400 focus:border-yellow-400 ${getThemeClasses(currentTheme, 'modal')}`}
                      placeholder="123456"
                      maxLength={6}
                      aria-label={translations[currentLanguage].pin}
                    />
                    {fieldErrors.pin && (
                      <p className="mt-1 text-xs text-red-500">{fieldErrors.pin}</p>
                    )}
                  </div>
                </div>
              </div>
              <div className="flex justify-end space-x-2 mt-6">
                <button
                  type="button"
                  onClick={() => setShowWithdrawModal(false)}
                  className={`font-semibold py-2 px-4 rounded-lg ${getThemeClasses(currentTheme, 'button-secondary')}`}
                >
                  {translations[currentLanguage].cancel}
                </button>
                {/* Submit button for Withdraw with loading indicator */}
                <button
                  type="submit"
                  className={`font-semibold py-2 px-4 rounded-lg ${getThemeClasses(currentTheme, 'button-withdraw')} ${isWithdrawing ? 'opacity-50 cursor-not-allowed' : ''}`}
                  disabled={isWithdrawing}
                >
                  {isWithdrawing ? (
                    <>
                      <div className={`animate-spin h-6 w-6 border-2 ${getThemeClasses(currentTheme, 'spinner')} rounded-full mr-2 shadow-sm`}></div>
                      {translations[currentLanguage].processing}
                    </>
                  ) : (
                    translations[currentLanguage].submit
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Finance;