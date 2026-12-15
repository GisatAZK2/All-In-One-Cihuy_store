const APP_URL = (import.meta.env.VITE_API_URL || import.meta.env.NEXT_PUBLIC_API_URL) || '';
const API_KEY = (import.meta.env.VITE_API_KEY || import.meta.env.NEXT_PUBLIC_API_KEY) || '';
const getBuyerToken = () => (typeof localStorage !== 'undefined' ? (localStorage.getItem('buyer_token') || localStorage.getItem('token')) : null);
const authHeaders = () => ({ ...(API_KEY && { 'x-api-key': API_KEY }), 'ngrok-skip-browser-warning': 'true', ...(getBuyerToken() && { Authorization: `Bearer ${getBuyerToken()}` }) });

export async function getChatList() {
  const response = await fetch(`${APP_URL}/chats/chats/list`, { headers: authHeaders(), credentials: 'include' });
  if (!response.ok) throw new Error(response.status === 401 ? 'Silakan login kembali.' : `Gagal memuat chat (${response.status}).`);
  return response.json();
}
export async function sendMessage(data, isMultipart = false) {
  const headers = authHeaders();
  let body;
  if (isMultipart) body = data;
  else { headers['Content-Type'] = 'application/json'; body = JSON.stringify({ sender_type: data.sender_type, body: data.body, type: data.type, ...(data.chat_id && { chat_id: data.chat_id }) }); }
  const response = await fetch(`${APP_URL}/chats/messages/send`, { method: 'POST', headers, credentials: 'include', body });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(result.message || `Gagal mengirim pesan (${response.status}).`);
  return result;
}
export async function deleteChat(chatId) {
  const response = await fetch(`${APP_URL}/chats/chats/${chatId}`, { method: 'DELETE', headers: authHeaders(), credentials: 'include' });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(result.message || `Gagal menghapus chat (${response.status}).`);
  return result;
}
export async function getStickers() {
  const response = await fetch(`${APP_URL}/sticker/all`, { headers: authHeaders(), credentials: 'include' });
  if (!response.ok) throw new Error(`Gagal memuat stiker (${response.status}).`);
  return response.json();
}
export async function createChat(type = 'admin') {
  const response = await fetch(`${APP_URL}/chats/create`, { method: 'POST', headers: { ...authHeaders(), 'Content-Type': 'application/json' }, credentials: 'include', body: JSON.stringify({ type }) });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(result.message || `Gagal membuat chat (${response.status}).`);
  return result;
}
export async function requestChatSocketTicket(surface = 'customer') {
  const path = surface === 'seller' ? '/seller/V1/chats/ws-ticket' : '/chats/ws-ticket';
  const response = await fetch(`${APP_URL}${path}`, { method: 'POST', headers: authHeaders(), credentials: 'include' });
  const result = await response.json().catch(() => ({}));
  if (!response.ok || !result.ticket) throw new Error(result.message || 'Sesi chat tidak valid. Silakan login kembali.');
  return result.ticket;
}
export function chatSocketUrl(surface, ticket) {
  const url = new URL(surface === 'seller' ? '/ws-seller' : '/ws-customer', APP_URL || window.location.origin);
  url.protocol = url.protocol === 'https:' ? 'wss:' : 'ws:';
  url.searchParams.set('ticket', ticket);
  return url.toString();
}