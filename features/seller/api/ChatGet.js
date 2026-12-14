export const APP_URL = process.env.NEXT_PUBLIC_API_URL || '';
export const API_KEY = process.env.NEXT_PUBLIC_API_KEY || '';
const getSellerToken = () => localStorage.getItem('seller_token') || localStorage.getItem('token');
const authHeaders = () => ({ 'Content-Type': 'application/json', ...(API_KEY && { 'x-api-key': API_KEY }), 'ngrok-skip-browser-warning': 'true', ...(getSellerToken() && { Authorization: `Bearer ${getSellerToken()}` }) });

export const requestSellerChatSocketTicket = async () => {
  const response = await fetch(`${APP_URL}/seller/V1/chats/ws-ticket`, { method: 'POST', headers: authHeaders(), credentials: 'include' });
  const result = await response.json().catch(() => ({}));
  if (!response.ok || !result.ticket) throw new Error(result.message || 'Sesi chat tidak valid. Silakan login kembali.');
  return result.ticket;
};
export const getAllChats = async () => {
  const response = await fetch(`${APP_URL}/seller/V1/chats/chats/list`, { headers: authHeaders(), credentials: 'include' });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(result.message || `Gagal mengambil daftar chat (${response.status}).`);
  return result;
};
export const getChatHistory = async (chatId) => {
  const response = await fetch(`${APP_URL}/seller/V1/chats/chats/${encodeURIComponent(chatId)}/messages`, {
    headers: authHeaders(),
    credentials: 'include',
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(result.message || `Gagal memuat riwayat chat (${response.status}).`);
  return Array.isArray(result) ? result : [];
};
export const getAllStickers = async () => {
  const response = await fetch(`${APP_URL}/sticker/all`, { headers: authHeaders(), credentials: 'include' });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(result.message || `Gagal memuat stiker (${response.status}).`);
  return result;
};
export const deleteChat = async (chatId) => {
  const response = await fetch(`${APP_URL}/seller/V1/chats/chats/${chatId}`, { method: 'DELETE', headers: authHeaders(), credentials: 'include' });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(result.message || `Gagal menghapus chat (${response.status}).`);
  return result;
};
export const sendMessage = async (formData) => {
  const token = getSellerToken();
  const headers = { ...(API_KEY && { 'x-api-key': API_KEY }), 'ngrok-skip-browser-warning': 'true', ...(token && { Authorization: `Bearer ${token}` }) };
  const response = await fetch(`${APP_URL}/seller/V1/messages/messages/send`, { method: 'POST', headers, credentials: 'include', body: formData });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(result.message || `Gagal mengirim pesan (${response.status}).`);
  return result;
};
