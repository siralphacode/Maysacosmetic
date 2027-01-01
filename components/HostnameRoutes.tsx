import React from "react";
import { Route, Routes } from "react-router-dom";
import type { SiteSurface } from "../lib/hostSurface";

export default function HostnameRoutes({
  surface,
  authentication,
  administration,
  children,
}: {
  surface: SiteSurface;
  authentication: React.ReactNode;
  administration: React.ReactNode;
  children: React.ReactNode;
}) {
  if (surface === "store") return <>{children}</>;
  const paths =
    surface === "admin"
      ? ["/", "/login", "/dashboard"]
      : [
          "/",
          "/login",
          "/register",
          "/forgot",
          "/forgot-password",
          "/reset",
          "/reset-password",
          "/verify",
        ];
  return (
    <Routes>
      {paths.map((path) => (
        <Route
          key={path}
          path={path}
          element={surface === "admin" ? administration : authentication}
        />
      ))}
      <Route
        path="*"
        element={
          <main className="min-h-screen bg-black text-white p-12">
            <h1>Page not found</h1>
            <a href="/">Return to sign in</a>
          </main>
        }
      />
    </Routes>
  );
}
