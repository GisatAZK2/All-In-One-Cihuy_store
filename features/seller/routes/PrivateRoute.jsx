import React from "react";
import { Navigate, Outlet, useLocation } from "react-router-dom";

const PrivateRoute = () => {
  const token = localStorage.getItem("seller_token") || localStorage.getItem("token");
  const isLoggedIn = localStorage.getItem("isLoggedIn") === "true" || Boolean(token);
  const location = useLocation();

  if (!isLoggedIn || !token) {
    // kalau belum login → balik ke /login
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  // kalau sudah login → render halaman private
  return <Outlet />;
};

export default PrivateRoute;
