const APP_URL = (process.env.NEXT_PUBLIC_API_URL || '');
const API_KEY = (process.env.NEXT_PUBLIC_API_KEY || '');

const defaultHeaders = {
  'x-api-key': API_KEY,
  'Content-Type': 'application/json',
  'ngrok-skip-browser-warning': 'true',
};
const getSellerToken = () => localStorage.getItem('seller_token') || localStorage.getItem('token');
const authHeaders = () => ({ ...defaultHeaders, ...(getSellerToken() && { Authorization: `Bearer ${getSellerToken()}` }) });

export async function getBalance() {
  try {
    if (!API_KEY) {
      throw new Error('API key not found');
    }
    const response = await fetch(`${APP_URL}/seller/V1/payment/balance`, {
      headers: authHeaders(),
      credentials: 'include',
    });
    if (!response.ok) {
      const contentType = response.headers.get('content-type');
      let errorMessage = `HTTP error! status: ${response.status}`;
      if (contentType && contentType.includes('application/json')) {
        const errorData = await response.json();
        errorMessage = errorData.message || errorMessage;
      } else {
        const errorText = await response.text();
        errorMessage = errorText || errorMessage;
      }
      throw new Error(errorMessage);
    }
    return await response.json();
  } catch (error) {
    throw new Error(error.message || 'Failed to fetch balance');
  }
}

export async function getTransactions() {
  try {
    if (!API_KEY) {
      throw new Error('API key not found');
    }
    const response = await fetch(`${APP_URL}/seller/V1/payment/transactions`, {
      headers: authHeaders(),
      credentials: 'include',
    });
    if (!response.ok) {
      const contentType = response.headers.get('content-type');
      let errorMessage = `HTTP error! status: ${response.status}`;
      if (contentType && contentType.includes('application/json')) {
        const errorData = await response.json();
        errorMessage = errorData.message || errorMessage;
      } else {
        const errorText = await response.text();
        errorMessage = errorText || errorMessage;
      }
      throw new Error(errorMessage);
    }
    return await response.json();
  } catch (error) {
    throw new Error(error.message || 'Failed to fetch transactions');
  }
}

export async function getWithdrawals() {
  try {
    if (!API_KEY) {
      throw new Error('API key not found');
    }
    const response = await fetch(`${APP_URL}/seller/V1/payment/withdrawals`, {
      headers: authHeaders(),
      credentials: 'include',
    });
    if (!response.ok) {
      const contentType = response.headers.get('content-type');
      let errorMessage = `HTTP error! status: ${response.status}`;
      if (contentType && contentType.includes('application/json')) {
        const errorData = await response.json();
        errorMessage = errorData.message || errorMessage;
      } else {
        const errorText = await response.text();
        errorMessage = errorText || errorMessage;
      }
      throw new Error(errorMessage);
    }
    return await response.json();
  } catch (error) {
    throw new Error(error.message || 'Failed to fetch withdrawals');
  }
}

export async function getBankCodes() {
  try {
    if (!API_KEY) {
      throw new Error('API key not found');
    }
    const response = await fetch(`${APP_URL}/seller/V1/payment/listbank`, {
      headers: authHeaders(),
      credentials: 'include',
    });
    if (!response.ok) {
      const contentType = response.headers.get('content-type');
      let errorMessage = `HTTP error! status: ${response.status}`;
      if (contentType && contentType.includes('application/json')) {
        const errorData = await response.json();
        errorMessage = errorData.message || errorMessage;
      } else {
        const errorText = await response.text();
        errorMessage = errorText || errorMessage;
      }
      throw new Error(errorMessage);
    }
    const data = await response.json();
    if (!data || !Array.isArray(data.banks)) {
      throw new Error('Invalid response format: banks array not found');
    }

    // Bank directory entries can be valid even when the backend has no logo
    // registered for that bank. The form already supports a text-only option.
    const bankCodes = data.banks
      .filter((bank) => bank && bank.code != null && String(bank.code).trim() && bank.name != null && String(bank.name).trim())
      .map((bank) => ({
        value: String(bank.code).trim(),
        label: String(bank.name).trim(),
        logo: typeof bank.logo === 'string' && bank.logo.trim() ? bank.logo.trim() : null,
      }));

    if (bankCodes.length === 0) {
      throw new Error('No valid bank codes found in response');
    }

    return bankCodes;
  } catch (error) {
    throw new Error(error.message || 'Failed to fetch bank codes');
  }
}

export async function setPin(sellerId, { old_pin, new_pin }) {
  try {
    if (!API_KEY) {
      throw new Error('API key not found');
    }
    if (!sellerId) {
      throw new Error('Seller ID not found');
    }
    if (!/^\d{4,6}$/.test(old_pin) || !/^\d{4,6}$/.test(new_pin)) {
      throw new Error('PIN must be 4-6 digits');
    }
    const response = await fetch(`${APP_URL}/seller/V1/auth/seller/change-pin/${sellerId}`, {
      method: 'POST',
      headers: authHeaders(),
      credentials: 'include',
      body: JSON.stringify({ old_pin, new_pin }),
    });
    if (!response.ok) {
      const contentType = response.headers.get('content-type');
      let errorMessage = `HTTP error! status: ${response.status}`;
      if (contentType && contentType.includes('application/json')) {
        const errorData = await response.json();
        errorMessage = errorData.error || errorMessage;
      } else {
        const errorText = await response.text();
        errorMessage = errorText || errorMessage;
      }
      throw new Error(errorMessage);
    }
    return await response.json();
  } catch (error) {
    throw new Error(error.message || 'Failed to set PIN');
  }
}

export async function requestPin(sellerId) {
  try {
    if (!API_KEY) {
      throw new Error('API key not found');
    }
    if (!sellerId) {
      throw new Error('Seller ID not found');
    }
    const response = await fetch(`${APP_URL}/seller/V1/auth/seller/request-pin/${sellerId}`, {
      method: 'POST',
      headers: authHeaders(),
      credentials: 'include',
    });
    if (!response.ok) {
      const contentType = response.headers.get('content-type');
      let errorMessage = `HTTP error! status: ${response.status}`;
      if (contentType && contentType.includes('application/json')) {
        const errorData = await response.json();
        errorMessage = errorData.error || errorMessage;
      } else {
        const errorText = await response.text();
        errorMessage = errorText || errorMessage;
      }
      throw new Error(errorMessage);
    }
    return await response.json();
  } catch (error) {
    throw new Error(error.message || 'Failed to request PIN');
  }
}

export async function withdrawBalance({ seller_id, amount, bankCode, accountNumber, accountHolderName, pin }) {
  try {
    if (!API_KEY) {
      throw new Error('API key not found');
    }
    if (!amount || amount <= 0) {
      throw new Error('Invalid amount');
    }
    if (!bankCode || !accountNumber || !accountHolderName) {
      throw new Error('Bank details are required');
    }
    if (!/^\d{4,6}$/.test(pin)) {
      throw new Error('PIN must be 4-6 digits');
    }
    if (!seller_id) {
      throw new Error('Seller ID not found');
    }

    const token = getSellerToken();
    if (!token) throw new Error('Please log in again before withdrawing');

    const withdrawal = {
      seller_id,
      amount,
      bank_code: bankCode,
      account_number: accountNumber,
      channel_properties: { account_holder_name: accountHolderName },
    };
    const authorizedHeaders = { ...defaultHeaders, Authorization: `Bearer ${token}` };
    const signatureResponse = await fetch(`${APP_URL}/seller/V1/payment/withdraw/signature`, {
      method: 'POST',
      headers: authorizedHeaders,
      credentials: 'include',
      body: JSON.stringify(withdrawal),
    });
    const signatureData = await signatureResponse.json().catch(() => ({}));
    if (!signatureResponse.ok) {
      throw new Error(signatureData.error || `Could not authorize withdrawal (${signatureResponse.status})`);
    }

    const response = await fetch(`${APP_URL}/seller/V1/payment/withdraw/batch`, {
      method: 'POST',
      headers: authorizedHeaders,
      credentials: 'include',
      body: JSON.stringify({
        ...withdrawal,
        pin,
        timestamp: signatureData.timestamp,
        signature: signatureData.signature,
      }),
    });
    if (!response.ok) {
      const contentType = response.headers.get('content-type');
      let errorMessage = `HTTP error! status: ${response.status}`;
      if (contentType && contentType.includes('application/json')) {
        const errorData = await response.json();
        errorMessage = errorData.error || errorMessage;
      } else {
        const errorText = await response.text();
        errorMessage = errorText || errorMessage;
      }
      throw new Error(errorMessage);
    }
    return await response.json();
  } catch (error) {
    throw new Error(error.message || 'Failed to process withdrawal');
  }
}
