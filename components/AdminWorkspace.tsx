import React, { useState } from "react";
import { Grid3X3, X, RefreshCw, LogOut, ExternalLink } from "lucide-react";
import BrandIdentity from "./BrandIdentity";
import { adminSections } from "../lib/workspaceNavigation";
import { formatMoney } from "../lib/api";

export function AdminOverview({
  data,
  onNavigate,
  from,
  to,
}: {
  data: any;
  onNavigate: (view: string) => unknown;
  from: string;
  to: string;
}) {
  const metrics = [
    ["Orders", data.orders],
    [
      "Gross sales",
      data.gross_sales_pence == null
        ? "—"
        : formatMoney(data.gross_sales_pence),
    ],
    [
      "Refunds",
      data.refunds_pence == null ? "—" : formatMoney(data.refunds_pence),
    ],
    ["New customers", data.new_customers],
    ["Returning customers", data.returning_customers],
    ["Abandoned carts", data.abandonedCarts],
  ];
  return (
    <section
      className="workspace-overview admin-overview"
      aria-label="Administration launchpad"
    >
      <p className="workspace-period">
        Reporting period: {from} – {to}
      </p>
      <div className="workspace-metrics admin-metrics">
        {metrics.map(([label, value]) => (
          <div className="workspace-metric" key={label}>
            <span>{label}</span>
            <strong>{value ?? "—"}</strong>
          </div>
        ))}
      </div>
      <div className="workspace-app-grid admin-app-grid">
        {adminSections
          .filter((s) => s.id !== "Dashboard")
          .map(({ id, icon: Icon, hint }) => (
            <button
              type="button"
              className="workspace-app-tile"
              key={id}
              onClick={() => onNavigate(id)}
              title={hint}
            >
              <Icon aria-hidden="true" />
              <span>{id}</span>
              <small>{hint}</small>
            </button>
          ))}
      </div>
    </section>
  );
}
export default function AdminWorkspace({
  view,
  user,
  onNavigate,
  onRefresh,
  onSignOut,
  children,
}: {
  view: string;
  user: any;
  onNavigate: (view: string) => boolean;
  onRefresh: () => void;
  onSignOut: () => void;
  children: React.ReactNode;
}) {
  const [launcher, setLauncher] = useState(false);
  const navigate = (id: string) => {
    if (onNavigate(id)) setLauncher(false);
  };
  const active = adminSections.find((s) => s.id === view),
    Icon = active?.icon || Grid3X3;
  return (
    <div className="workspace-shell admin-workspace">
      <header className="workspace-topbar">
        <BrandIdentity />
        <div className="workspace-page-title">
          <Icon aria-hidden="true" />
          <div>
            <h1>{view}</h1>
            <p>Administration · {user.role}</p>
          </div>
        </div>
        <div className="workspace-top-actions">
          <a
            href="https://maysacosmetic.uk"
            target="_blank"
            rel="noreferrer"
            className="workspace-icon-button"
            aria-label="Open storefront"
            title="Open storefront"
          >
            <ExternalLink />
          </a>
          <button
            type="button"
            onClick={onRefresh}
            className="workspace-icon-button"
            aria-label="Refresh live records"
            title="Refresh"
          >
            <RefreshCw />
          </button>
          <button
            type="button"
            onClick={() => setLauncher((v) => !v)}
            className="workspace-icon-button"
            aria-label={launcher ? "Close all sections" : "Open all sections"}
            aria-expanded={launcher}
          >
            {launcher ? <X /> : <Grid3X3 />}
          </button>
          <button
            type="button"
            onClick={onSignOut}
            className="workspace-icon-button"
            aria-label="Sign out"
            title="Sign out"
          >
            <LogOut />
          </button>
        </div>
      </header>
      <div className="workspace-body">
        <aside
          className="workspace-sidebar"
          aria-label="Administration sections"
        >
          <nav className="workspace-side-nav">
            {adminSections.map(({ id, icon: ItemIcon, hint }) => (
              <button
                type="button"
                key={id}
                onClick={() => navigate(id)}
                aria-current={view === id ? "page" : undefined}
                title={hint}
              >
                <ItemIcon aria-hidden="true" />
                <span>{id}</span>
              </button>
            ))}
          </nav>
        </aside>
        <main
          className="workspace-panel"
          id="admin-workspace-content"
          aria-label={view}
          key={view}
        >
          {children}
        </main>
        {launcher && (
          <section
            className="workspace-launcher"
            aria-label="All administration sections"
          >
            <h2>Choose a workspace</h2>
            <nav className="workspace-app-grid admin-app-grid">
              {adminSections.map(({ id, icon: ItemIcon, hint }) => (
                <button
                  type="button"
                  key={id}
                  className="workspace-app-tile"
                  onClick={() => navigate(id)}
                  title={hint}
                >
                  <ItemIcon aria-hidden="true" />
                  <span>{id}</span>
                </button>
              ))}
            </nav>
          </section>
        )}
      </div>
      <nav
        className="workspace-dock"
        aria-label="Important administration actions"
      >
        {["Dashboard", "Products", "Orders", "Media", "Settings"].map((id) => {
          const item = adminSections.find((s) => s.id === id)!;
          const DockIcon = item.icon;
          return (
            <button
              type="button"
              key={id}
              onClick={() => navigate(id)}
              aria-current={view === id ? "page" : undefined}
            >
              <DockIcon aria-hidden="true" />
              <span>{id}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
