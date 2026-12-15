import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';

const NotificationContext = createContext<any>(null);
const APP_URL = process.env.NEXT_PUBLIC_API_URL || '';
const API_KEY = process.env.NEXT_PUBLIC_API_KEY || '';

function buildHeaders() {
  const token = typeof window !== 'undefined' ? localStorage.getItem('seller_token') || localStorage.getItem('token') : '';
  return {
    'x-api-key': API_KEY,
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

export const NotificationProvider = ({ children }: any) => {
  const [notifications, setNotifications] = useState<any[]>(() => {
    if (typeof window === 'undefined') return [];
    try {
      const savedNotifications = localStorage.getItem('notifications');
      const parsed = savedNotifications ? JSON.parse(savedNotifications) : [];
      return Array.isArray(parsed) ? parsed.slice(0, 15) : [];
    } catch {
      return [];
    }
  });

  const refreshFromServer = useCallback(async () => {
    if (typeof window === 'undefined') return;
    const token = localStorage.getItem('seller_token') || localStorage.getItem('token');
    if (!token) return;
    try {
      const res = await fetch(`${APP_URL}/seller/V1/notifications`, {
        headers: buildHeaders(),
        credentials: 'include',
      });
      if (!res.ok) return;
      const data = await res.json();
      if (Array.isArray(data?.notifications)) {
        const normalized = data.notifications.map((n: any) => ({
          id: n.id,
          message: n.title ? `${n.title}: ${n.message}` : n.message,
          title: n.title,
          category: n.category,
          link_url: n.link_url,
          read: Boolean(n.is_read),
          time: n.created_at
            ? new Date(n.created_at).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })
            : '',
        }));
        setNotifications(normalized.slice(0, 15));
      }
    } catch {
      // Keep local fallback when server unreachable
    }
  }, []);

  useEffect(() => {
    refreshFromServer();
    const id = setInterval(refreshFromServer, 30000);
    return () => clearInterval(id);
  }, [refreshFromServer]);

  useEffect(() => {
    try {
      localStorage.setItem('notifications', JSON.stringify(notifications.slice(0, 15)));
    } catch {
      // ignore storage quota errors
    }
  }, [notifications]);

  const addNotification = (message: string) => {
    const id = Date.now();
    const newNotification = {
      id,
      message,
      read: false,
      time: new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }),
    };
    setNotifications((prev) => [newNotification, ...prev].slice(0, 15));
  };

  const markAsRead = async (notificationId: string | number) => {
    setNotifications((prev) =>
      prev.map((notif) => (notif.id === notificationId ? { ...notif, read: true } : notif))
    );
    if (typeof notificationId === 'string' && notificationId.includes('-')) {
      fetch(`${APP_URL}/seller/V1/notifications/${notificationId}/read`, {
        method: 'POST',
        headers: buildHeaders(),
        credentials: 'include',
      }).catch(() => {});
    }
  };

  return (
    <NotificationContext.Provider value={{ notifications, addNotification, markAsRead, refreshFromServer }}>
      {children}
    </NotificationContext.Provider>
  );
};

export const useNotifications = () => {
  const context = useContext(NotificationContext);
  if (!context) {
    throw new Error('useNotifications harus digunakan di dalam NotificationProvider');
  }
  return context;
};
