import React, { useContext, useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  ShoppingBag,
  RefreshCw,
  LogOut,
  ShieldCheck,
  ShieldAlert,
  Send,
} from "lucide-react";
import { AuthContext } from "../App";
import { api, send, formatMoney } from "../lib/api";
import { customerSections } from "../lib/workspaceNavigation";
import BrandIdentity from "./BrandIdentity";
import AccountTools from "./AccountTools";
import Affiliate from "../pages/AffiliatePortal";

function CustomerSupport() {
  const [messages, setMessages] = useState<any[]>([]),
    [text, setText] = useState(""),
    [error, setError] = useState(""),
    [sending, setSending] = useState(false);
  useEffect(() => {
    let active = true;
    const load = () =>
      api("/chat")
        .then((p) => {
          if (active) setMessages(p.messages);
        })
        .catch((e) => {
          if (active) setError(e.message);
        });
    void load();
    const timer = setInterval(load, 5000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, []);
  return (
    <section className="customer-support">
      <p className="workspace-help">Send a message to the MAYSA team.</p>
      {error && (
        <p role="alert" className="text-red-300">
          {error}
        </p>
      )}
      <div className="support-messages" aria-live="polite">
        {!messages.length && (
          <p className="workspace-empty">No messages yet. How can we help?</p>
        )}
        {messages.map((m) => (
          <article
            className={m.administrator_id ? "support-reply" : "support-own"}
            key={m.id}
          >
            <strong>{m.administrator_id ? "MAYSA team" : "You"}</strong>
            <p>{m.text}</p>
            <time>{new Date(m.created_at).toLocaleString()}</time>
          </article>
        ))}
      </div>
      <form
        className="support-composer"
        onSubmit={async (e) => {
          e.preventDefault();
          if (!text.trim() || sending) return;
          setSending(true);
          setError("");
          try {
            await send("/chat", { text: text.trim() });
            setText("");
            setMessages((await api("/chat")).messages);
          } catch (e) {
            setError((e as Error).message);
          } finally {
            setSending(false);
          }
        }}
      >
        <label className="sr-only" htmlFor="support-message">
          Message
        </label>
        <textarea
          id="support-message"
          maxLength={1200}
          required
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Your message"
        />
        <button
          type="submit"
          disabled={sending || !text.trim()}
          aria-label="Send message"
        >
          <Send aria-hidden="true" />
        </button>
      </form>
    </section>
  );
}
export default function CustomerDashboard() {
  const { user, logout, login } = useContext(AuthContext),
    [params, setParams] = useSearchParams();
  const requested = params.get("view") || "overview",
    section =
      customerSections.find((s) => s.id === requested) || customerSections[0],
    view = section.id,
    Icon = section.icon;
  const [summary, setSummary] = useState<any>(null),
    [error, setError] = useState(""),
    [loading, setLoading] = useState(false),
    [refreshKey, setRefreshKey] = useState(0);
  const load = async () => {
    setLoading(true);
    setError("");
    try {
      const [orders, addresses, notifications] = await Promise.all([
        api("/customer/orders"),
        api("/customer/addresses"),
        api("/customer/notifications"),
      ]);
      setSummary({
        orders: orders.orders,
        addresses: addresses.addresses,
        notifications: notifications.notifications,
      });
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    if (view === "overview" || view === "payments") void load();
  }, [view, user?.id]);
  const navigate = (id: string) => setParams({ view: id });
  const payments = (summary?.orders || []).flatMap((order: any) =>
    (order.payments || []).map((payment: any) => ({
      ...payment,
      orderId: order.id,
    })),
  );
  const unread = summary?.notifications.filter((n: any) => !n.read_at).length;
  return (
    <div className="workspace-shell customer-workspace">
      <header className="workspace-topbar">
        <Link to="/shop" aria-label="MAYSA storefront">
          <BrandIdentity />
        </Link>
        <div className="workspace-page-title">
          <Icon aria-hidden="true" />
          <div>
            <h1>{section.label}</h1>
            <p>{user?.name}</p>
          </div>
        </div>
        <div className="workspace-top-actions">
          <button
            type="button"
            className="workspace-icon-button"
            onClick={() => {
              void load();
              login();
              setRefreshKey((v) => v + 1);
            }}
            aria-label="Refresh account"
          >
            <RefreshCw />
          </button>
          <button
            type="button"
            className="workspace-icon-button"
            onClick={logout}
            aria-label="Sign out"
          >
            <LogOut />
          </button>
        </div>
      </header>
      <div className="workspace-body">
        <aside className="workspace-sidebar" aria-label="Account sections">
          <nav className="workspace-side-nav">
            {customerSections.map(({ id, label, icon: NavIcon, hint }) => (
              <button
                type="button"
                key={id}
                title={hint}
                onClick={() => navigate(id)}
                aria-current={view === id ? "page" : undefined}
              >
                <NavIcon aria-hidden="true" />
                <span>{label}</span>
              </button>
            ))}
            <Link to="/shop">
              <ShoppingBag aria-hidden="true" />
              <span>Shop</span>
            </Link>
          </nav>
        </aside>
        <main
          className={
            "workspace-panel " +
            (view === "overview" ? "customer-overview-panel" : "")
          }
          id="customer-workspace-content"
          aria-label={section.label}
        >
          {error && (
            <p role="alert" className="workspace-error">
              {error}
            </p>
          )}
          {view === "overview" ? (
            <section className="workspace-overview customer-overview">
              <div className="customer-welcome">
                <div>
                  <h2>Your account</h2>
                  <p>Choose a service below.</p>
                </div>
                <a
                  className={
                    "verification-chip " +
                    (user?.emailVerified ? "is-verified" : "")
                  }
                  href="/auth/start?manage=1"
                >
                  {user?.emailVerified ? <ShieldCheck /> : <ShieldAlert />}
                  {user?.emailVerified ? "Verified" : "Verify email"}
                </a>
              </div>
              <div className="workspace-metrics customer-metrics">
                <div className="workspace-metric">
                  <span>Orders</span>
                  <strong>{summary?.orders.length ?? "—"}</strong>
                </div>
                <div className="workspace-metric">
                  <span>Saved addresses</span>
                  <strong>{summary?.addresses.length ?? "—"}</strong>
                </div>
                <div className="workspace-metric">
                  <span>Unread updates</span>
                  <strong>{unread ?? "—"}</strong>
                </div>
              </div>
              <div className="workspace-app-grid customer-app-grid">
                {customerSections
                  .filter((s) => s.id !== "overview")
                  .map(({ id, label, icon: TileIcon, hint }) => (
                    <button
                      type="button"
                      key={id}
                      className="workspace-app-tile"
                      onClick={() => navigate(id)}
                      title={hint}
                    >
                      <TileIcon aria-hidden="true" />
                      <span>{label}</span>
                      <small>{hint}</small>
                    </button>
                  ))}
                <Link to="/shop" className="workspace-app-tile">
                  <ShoppingBag aria-hidden="true" />
                  <span>Shop</span>
                  <small>Explore the collection</small>
                </Link>
              </div>
            </section>
          ) : view === "payments" ? (
            <section className="space-y-4">
              <h2 className="workspace-section-heading">Recorded payments</h2>
              {loading && <p role="status">Loading payments...</p>}
              {!loading && !payments.length && (
                <p className="workspace-empty">
                  No payments have been recorded for your orders.
                </p>
              )}
              {payments.map((p: any) => (
                <article className="workspace-record" key={p.id}>
                  <strong>{formatMoney(p.amount_pence)}</strong>
                  <p>
                    {p.provider} · {p.status}
                  </p>
                  <p className="break-all">Order {p.orderId}</p>
                  <p>
                    Fee:{" "}
                    {p.fee_pence == null
                      ? "Not recorded"
                      : formatMoney(p.fee_pence)}
                  </p>
                  <p className="break-all">
                    Reference:{" "}
                    {p.capture_id || p.provider_order_id || "Not recorded"}
                  </p>
                  <p>{new Date(p.created_at).toLocaleDateString()}</p>
                  <a
                    className="underline"
                    href={"/api/customer/orders/" + p.orderId + "/invoice"}
                    target="_blank"
                    rel="noreferrer"
                  >
                    View invoice
                  </a>
                </article>
              ))}
            </section>
          ) : view === "support" ? (
            <CustomerSupport />
          ) : view === "affiliate" ? (
            <Affiliate embedded />
          ) : (
            <AccountTools
              key={view}
              activeView={section.label}
              refreshKey={refreshKey}
            />
          )}
        </main>
      </div>
      <nav className="workspace-dock" aria-label="Important account actions">
        {["overview", "orders", "shop", "support", "profile"].map((id) => {
          if (id === "shop")
            return (
              <Link to="/shop" key={id}>
                <ShoppingBag aria-hidden="true" />
                <span>Shop</span>
              </Link>
            );
          const item = customerSections.find((s) => s.id === id)!;
          const DockIcon = item.icon;
          return (
            <button
              type="button"
              key={id}
              onClick={() => navigate(id)}
              aria-current={view === id ? "page" : undefined}
            >
              <DockIcon aria-hidden="true" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
