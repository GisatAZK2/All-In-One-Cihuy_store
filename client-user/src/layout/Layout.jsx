import { useEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import ButtonUp from '../Ui/ButtonUp';
import ChatFloating from '../Ui/ChatFloating';
import Header from './Header';
import Splash from './splash';
import { saveLocationToStorage } from '../utils/Produk/HasilProductShortUtils';

function LocationPermissionBootstrap() {
  useEffect(() => {
    let active = true;
    let permissionStatus;

    const updateLocation = () => {
      if (!navigator.geolocation) return;
      navigator.geolocation.getCurrentPosition(
        (position) => {
          if (!active) return;
          saveLocationToStorage(position.coords.latitude, position.coords.longitude);
        },
        () => {},
        { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
      );
    };

    const initializeLocation = async () => {
      if (!navigator.geolocation) return;

      try {
        if (!navigator.permissions?.query) {
          updateLocation();
          return;
        }

        permissionStatus = await navigator.permissions.query({ name: 'geolocation' });
        if (!active) return;

        if (permissionStatus.state === 'granted') {
          updateLocation();
        } else if (
          permissionStatus.state === 'prompt' &&
          sessionStorage.getItem('locationPermissionPrompted') !== 'true'
        ) {
          sessionStorage.setItem('locationPermissionPrompted', 'true');
          updateLocation();
        }
        permissionStatus.onchange = () => {
          if (!active) return;
          if (permissionStatus.state === 'granted') updateLocation();
          else if (permissionStatus.state === 'denied') localStorage.removeItem('userLocation');
        };
      } catch {
        updateLocation();
      }
    };

    initializeLocation();
    return () => {
      active = false;
      if (permissionStatus) permissionStatus.onchange = null;
    };
  }, []);

  return null;
}

export default function MainContent() {
  const { pathname } = useLocation();
  const isChatPage = pathname === '/chat';
  const isSearchPage = pathname === '/search';

  return (
    <div className="relative flex-1 flex flex-col bg-[#FFFDF7] text-[#24333C]">
      <LocationPermissionBootstrap />
      {!isChatPage && !isSearchPage && <Splash />}
      {!isChatPage && !isSearchPage && <Header />}
      <main className="flex-1 w-full">
        <Outlet />
        {!isChatPage && !isSearchPage && <ButtonUp />}
        {!isChatPage && !isSearchPage && <ChatFloating />}
      </main>
    </div>
  );
}
