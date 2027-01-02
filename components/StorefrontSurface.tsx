import React from "react";
import { useLocation } from "react-router-dom";
import UserPortal from "../pages/UserPortal";
export default function StorefrontSurface({
  children,
}: {
  children: React.ReactNode;
}) {
  const { pathname } = useLocation();
  return /^\/portal(?:\/|$)/.test(pathname) ? <UserPortal /> : <>{children}</>;
}
