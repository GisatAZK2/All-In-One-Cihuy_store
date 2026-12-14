import React from "react";
import { Navigate, Outlet, useLocation } from "react-router-dom";

const ALLOWED_PUBLIC_ROUTES = ["/verify-otp", "/forgot-password", "/register-seller", "/login"];

const PublicRoute = () => {
  const isLoggedIn = localStorage.getItem("isLoggedIn") === "true";
  const token = localStorage.getItem("seller_token") || localStorage.getItem("token");
  const location = useLocation();

  if (isLoggedIn && token && !ALLOWED_PUBLIC_ROUTES.includes(location.pathname)) {
    if (location.pathname !== "/dashboard") {
      return <Navigate to="/dashboard" replace />;
    }
  }

  return <Outlet />;
};

export default PublicRoute;
