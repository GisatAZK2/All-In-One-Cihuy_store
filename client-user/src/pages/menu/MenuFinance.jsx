import { motion } from 'framer-motion';
import PropTypes from 'prop-types';
import { Link } from 'react-router-dom';
import { Wallet, Lock, X, Eye } from 'lucide-react';
import PasswordInput from '../../Ui/PasswordInput';
import { useMenuFinance } from '../../hooks/Menu/useMenuFinance';

const MenuFinance = ({ title = 'KEUANGAN' }) => {
  const {
    error,
    isLoading,
    balance,
    bankDetails,
    transactions,
    showPinModal,
    pinData,
    fieldErrors,
    isSettingPin,
    isViewingPin,
    setShowPinModal,
    handleSetOrChangePin,
    handleRequestPin,
    handlePinInputChange,
    formatCurrency,
    formatDate,
    formatSource,
  } = useMenuFinance();

  if (error) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-gray-50 to-white flex items-center justify-center">
        <div className="rounded-lg shadow p-6 max-w-md w-full text-center bg-white">
          <div className="p-3 rounded-full w-16 h-16 flex items-center justify-center mx-auto mb-4 bg-gray-100">
            <X className="h-8 w-8 text-gray-500" />
          </div>
          <h3 className="text-xl font-bold text-gray-800 mb-2">Error</h3>
          <p className="text-sm text-gray-600 mb-6">{error}</p>
          <Link
            to="/login"
            className="inline-flex items-center gap-2 px-6 py-2 rounded-lg font-medium transition-colors bg-yellow-500 text-white hover:bg-yellow-600"
          >
            Login
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mt-15 min-h-screen bg-gray-100 p-4 sm:p-6 lg:p-8">
      <div className="shadow-sm rounded-lg bg-white">
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {isLoading ? (
          <div className="flex justify-center py-12">
            <motion.div
              animate={{ rotate: 360 }}
              transition={{ duration: 1, repeat: Infinity }}
              className="h-12 w-12 border-4 border-t-yellow-500 border-gray-200 rounded-full"
            ></motion.div>
          </div>
        ) : (
          <>
            <div className="rounded-lg shadow-sm border p-6 mb-6 bg-white">
              <h2 className="text-xl font-semibold mb-4 text-gray-800">Saldo Anda</h2>
              <p className="text-2xl font-bold text-green-600">{formatCurrency(balance.total)}</p>
              <div className="mt-4 text-sm text-gray-600">
                <p><strong>Saldo Tersedia:</strong> {formatCurrency(balance.withdrawable)}</p>
                <p><strong>Saldo Tertunda:</strong> {formatCurrency(balance.pending)}</p>
                <p><strong>Nama Pemilik Rekening:</strong> {bankDetails.account_holder_name || 'Tidak tersedia'}</p>
                <p><strong>Nomor Rekening:</strong> {bankDetails.account_number || 'Tidak tersedia'}</p>
                <p><strong>Kode Bank:</strong> {bankDetails.bank_code || 'Tidak tersedia'}</p>
              </div>
              <div className="mt-4 flex space-x-4">
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => setShowPinModal(true)}
                  className={`flex items-center px-4 py-2 rounded-lg font-semibold transition-colors bg-yellow-500 text-white hover:bg-yellow-600 ${isSettingPin ? 'opacity-50 cursor-not-allowed' : ''}`}
                  disabled={isSettingPin}
                >
                  {isSettingPin ? (
                    <>
                      <div className="animate-spin h-6 w-6 border-2 border-t-white rounded-full mr-2"></div>
                      Memproses...
                    </>
                  ) : (
                    <>
                      <Lock className="h-5 w-5 mr-2" />
                      {balance.hasPin ? 'Ubah PIN' : 'Atur PIN'}
                    </>
                  )}
                </motion.button>
              </div>
            </div>

            <div className="mb-6">
              <h2 className="text-xl font-semibold mb-4 text-gray-800">Riwayat Transaksi</h2>
              {transactions.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
                  {transactions.map((transaction) => (
                    <div
                      key={transaction.id}
                      className="rounded-lg shadow-sm border p-4 sm:p-5 hover:shadow-md transition-shadow bg-white"
                    >
                      <div className="flex items-center justify-between mb-3">
                        <h3 className="text-base sm:text-lg font-semibold">
                          {formatSource(transaction.metadata?.source)}
                        </h3>
                        <span
                          className={`px-2 py-1 text-xs font-medium rounded-full ${
                            transaction.type === 'credit'
                              ? 'bg-green-100 text-green-800'
                              : 'bg-red-100 text-red-800'
                          }`}
                        >
                          {transaction.type === 'credit' ? 'Kredit' : 'Debit'}
                        </span>
                      </div>
                      <p className="text-xs sm:text-sm text-gray-600 mb-3">
                        Jumlah: {formatCurrency(transaction.amount)}
                      </p>
                      <p className="text-xs sm:text-sm text-gray-500 mb-3">
                        {formatDate(transaction.timestamp)}
                      </p>
                      <p className="text-xs sm:text-sm text-gray-500">
                        ID: {transaction.id}
                      </p>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="rounded-lg shadow-sm border p-6 text-center bg-white">
                  <div className="mx-auto flex items-center justify-center h-10 w-10 sm:h-12 sm:w-12 rounded-full bg-gray-100">
                    <Wallet className="h-5 w-5 sm:h-6 sm:w-6 text-gray-500" />
                  </div>
                  <h3 className="text-base sm:text-lg font-medium mb-1 text-gray-800">Tidak Ada Transaksi</h3>
                  <p className="text-xs sm:text-sm text-gray-600 mb-4 sm:mb-6">
                    Belum ada transaksi yang tercatat.
                  </p>
                </div>
              )}
            </div>
          </>
        )}
      </div>

      {showPinModal && (
        <div className="fixed inset-0 backdrop-blur-md flex items-center justify-center z-50">
          <div className="rounded-lg p-6 w-full max-w-md bg-white">
            <h2 className="text-xl font-semibold mb-4">{balance.hasPin ? 'Ubah PIN' : 'Atur PIN'}</h2>
            <form onSubmit={handleSetOrChangePin}>
              {balance.hasPin && (
                <div className="mb-4">
                  <label htmlFor="oldPin" className="block text-sm font-medium text-gray-700">
                    PIN Lama
                  </label>
                  <div className="relative mt-1">
                    <Lock size={20} className="absolute left-3 top-2.5 text-gray-500" />
                    <PasswordInput
                      id="oldPin"
                      fieldLabel="PIN"
                      name="oldPin"
                      value={pinData.oldPin}
                      onChange={handlePinInputChange}
                      className="w-full pl-10 pr-3 py-2 border rounded-lg focus:ring-2 focus:ring-yellow-400 focus:border-yellow-400"
                      placeholder="123456"
                      maxLength="6"
                    />
                    {fieldErrors.oldPin && (
                      <p className="mt-1 text-xs text-red-500">{fieldErrors.oldPin}</p>
                    )}
                  </div>
                </div>
              )}
              <div className="mb-4">
                <label htmlFor="newPin" className="block text-sm font-medium text-gray-700">
                  PIN Baru (4-6 Digit)
                </label>
                <div className="relative mt-1">
                  <Lock size={20} className="absolute left-3 top-2.5 text-gray-500" />
                  <PasswordInput
                    id="newPin"
                    fieldLabel="PIN"
                    name="newPin"
                    value={pinData.newPin}
                    onChange={handlePinInputChange}
                    className="w-full pl-10 pr-3 py-2 border rounded-lg focus:ring-2 focus:ring-yellow-400 focus:border-yellow-400"
                    placeholder="123456"
                    maxLength="6"
                  />
                  {fieldErrors.newPin && (
                    <p className="mt-1 text-xs text-red-500">{fieldErrors.newPin}</p>
                  )}
                </div>
              </div>
              {balance.hasPin && (
                <div className="flex justify-between mb-4">
                  <motion.button
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    type="button"
                    onClick={handleRequestPin}
                    className={`flex items-center px-4 py-2 rounded-lg font-semibold transition-colors bg-gray-500 text-white hover:bg-gray-600 ${isViewingPin ? 'opacity-50 cursor-not-allowed' : ''}`}
                    disabled={isViewingPin}
                  >
                    {isViewingPin ? (
                      <>
                        <div className="animate-spin h-6 w-6 border-2 border-t-white rounded-full mr-2"></div>
                        Memproses...
                      </>
                    ) : (
                      <>
                        <Eye className="h-5 w-5 mr-2" />
                        Minta PIN
                      </>
                    )}
                  </motion.button>
                </div>
              )}
              <div className="flex justify-end space-x-2">
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  type="button"
                  onClick={() => setShowPinModal(false)}
                  className="font-semibold py-2 px-4 rounded-lg bg-gray-200 text-gray-800 hover:bg-gray-300"
                >
                  Batal
                </motion.button>
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  type="submit"
                  className={`font-semibold py-2 px-4 rounded-lg bg-yellow-500 text-white hover:bg-yellow-600 ${isSettingPin ? 'opacity-50 cursor-not-allowed' : ''}`}
                  disabled={isSettingPin}
                >
                  {isSettingPin ? (
                    <>
                      <div className="animate-spin h-6 w-6 border-2 border-t-white rounded-full mr-2"></div>
                      Memproses...
                    </>
                  ) : (
                    'Kirim'
                  )}
                </motion.button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

MenuFinance.propTypes = {
  title: PropTypes.string,
};

export default MenuFinance;
