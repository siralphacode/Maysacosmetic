import React, { useContext, useEffect, useState } from "react";
import { AuthContext } from "../App";
import { api, send, formatMoney } from "../lib/api";
import { input, button, card, f, Editor } from "./AdminShared";
const addressFields = [
  f("firstName"),
  f("lastName"),
  f("company"),
  f("line1"),
  f("line2"),
  f("city"),
  f("region"),
  f("postcode"),
  f("country"),
  f("phone"),
  f("instructions", "textarea"),
  f("isDefault", "checkbox"),
];
export default function AccountTools({
  activeView,
  refreshKey = 0,
}: { activeView?: string; refreshKey?: number } = {}) {
  const { user, login } = useContext(AuthContext),
    [localView, setView] = useState(""),
    [data, setData] = useState<any>({}),
    [error, setError] = useState(""),
    [notice, setNotice] = useState(""),
    [editor, setEditor] = useState<any>(null);
  const view = activeView ?? localView;
  const load = async () => {
    if (!view) return;
    const paths: Record<string, string> = {
      Addresses: "/customer/addresses",
      Notifications: "/customer/notifications",
      Wishlist: "/customer/wishlist",
      Orders: "/customer/orders",
      Profile: "/customer/profile",
    };
    if (paths[view]) setData(await api(paths[view]));
  };
  useEffect(() => {
    void load().catch((e) => setError(e.message));
  }, [view, refreshKey]);
  const run = async (fn: () => Promise<any>) => {
    try {
      setError("");
      await fn();
      setNotice("Saved.");
      await load();
    } catch (e) {
      setError((e as Error).message);
    }
  };
  const edit = (title: string, fields: any[], initial: any, onSave: any) =>
    setEditor({
      title,
      fields,
      initial,
      onSave: async (b: any) => {
        await onSave(b);
        await load();
      },
    });
  return (
    <section className={(activeView ? "" : card) + " space-y-5"}>
      {!activeView && (
        <>
          <h2 className="font-serif text-xl">Account services</h2>
          {!user?.emailVerified && (
            <p className="text-amber-300 text-sm">
              Your email needs verification.{" "}
              <a className="underline" href="/auth/start?manage=1">
                Open secure authentication
              </a>
            </p>
          )}
          <div className="flex flex-wrap gap-2">
            {[
              "Profile",
              "Addresses",
              "Orders",
              "Wishlist",
              "Notifications",
              "Security",
              "Privacy",
            ].map((x) => (
              <button
                key={x}
                className={button}
                onClick={() => {
                  setView(x);
                  setEditor(null);
                  setError("");
                  setData({});
                }}
              >
                {x}
              </button>
            ))}
          </div>
        </>
      )}
      {error && (
        <p role="alert" className="text-red-300">
          {error}
        </p>
      )}
      {notice && (
        <p role="status" className="text-emerald-300">
          {notice}
        </p>
      )}
      {editor ? (
        <Editor {...editor} onClose={() => setEditor(null)} />
      ) : (
        <>
          {view === "Profile" && (
            <>
              <p>
                {data.profile?.name} · {data.profile?.email}
              </p>
              <button
                className={button}
                onClick={() =>
                  edit("Edit profile", [f("name")], data.profile, (b: any) =>
                    send("/customer/profile", b, "PUT").then(() => login()),
                  )
                }
              >
                Edit name
              </button>
            </>
          )}
          {view === "Addresses" && (
            <>
              <button
                className={button}
                onClick={() =>
                  edit(
                    "Add address",
                    addressFields,
                    { country: "GB" },
                    (b: any) => send("/customer/addresses", b),
                  )
                }
              >
                Add address
              </button>
              {(data.addresses || []).map((a: any) => (
                <div
                  key={a.id}
                  className="rounded-xl border border-white/10 p-4 space-y-3"
                >
                  <p>
                    {a.first_name} {a.last_name} · {a.line1}, {a.city},{" "}
                    {a.postcode} {a.is_default ? "· Default" : ""}
                  </p>
                  <button
                    className={button}
                    onClick={() =>
                      edit(
                        "Edit address",
                        addressFields,
                        {
                          firstName: a.first_name,
                          lastName: a.last_name,
                          ...a,
                          isDefault: Boolean(a.is_default),
                        },
                        (b: any) =>
                          send("/customer/addresses/" + a.id, b, "PUT"),
                      )
                    }
                  >
                    Edit
                  </button>
                  <button
                    className={button + " ml-3"}
                    onClick={() =>
                      confirm(
                        "Remove this saved address? Order addresses are retained.",
                      ) &&
                      void run(() =>
                        api("/customer/addresses/" + a.id, {
                          method: "DELETE",
                        }),
                      )
                    }
                  >
                    Remove
                  </button>
                </div>
              ))}
            </>
          )}
          {view === "Orders" &&
            Array.isArray(data.orders) &&
            !data.orders.length && (
              <p className="workspace-empty">
                No orders yet. Visit the shop to explore the collection.
              </p>
            )}
          {view === "Addresses" &&
            Array.isArray(data.addresses) &&
            !data.addresses.length && (
              <p className="workspace-empty">
                No saved addresses. Add a delivery address above.
              </p>
            )}
          {view === "Orders" &&
            (data.orders || []).map((o: any) => (
              <div
                key={o.id}
                className="rounded-xl border border-white/10 p-5 space-y-3"
              >
                <p>
                  {o.id} · {o.status} · {formatMoney(o.total_pence)}
                </p>
                <a
                  className="underline text-xs"
                  target="_blank"
                  rel="noreferrer"
                  href={"/api/customer/orders/" + o.id + "/invoice"}
                >
                  Invoice / Save PDF
                </a>
                {o.items.map((i: any) => (
                  <p key={i.id} className="text-sm">
                    {i.name} × {i.quantity}
                  </p>
                ))}
                {o.shipments.map((s: any) => (
                  <p key={s.id}>
                    {s.carrier}: {s.tracking_number}{" "}
                    {s.tracking_url && (
                      <a
                        rel="noreferrer"
                        target="_blank"
                        href={s.tracking_url}
                        className="underline"
                      >
                        Track shipment
                      </a>
                    )}
                  </p>
                ))}
                <ol className="text-xs text-zinc-400 space-y-2">
                  {o.history.map((h: any) => (
                    <li key={h.id}>
                      {h.created_at}: {h.to_status}
                    </li>
                  ))}
                </ol>
                {o.status === "pending_payment" &&
                  !o.payments.some((p: any) => p.provider_order_id) && (
                    <button
                      className={button}
                      onClick={() =>
                        void run(() =>
                          send("/customer/orders/" + o.id + "/cancel", {}),
                        )
                      }
                    >
                      Cancel unpaid order
                    </button>
                  )}
              </div>
            ))}
          {view === "Notifications" && (
            <>
              <button
                className={button}
                onClick={() =>
                  void run(() => send("/customer/notifications/read", {}))
                }
              >
                Mark all read
              </button>
              {(data.notifications || []).map((n: any) => (
                <p key={n.id} className="rounded-xl bg-white/5 p-4">
                  {n.title}: {n.body}
                </p>
              ))}
            </>
          )}
          {view === "Wishlist" && (
            <>
              <p className="text-xs text-zinc-500">
                Save products from their detail view.
              </p>
              {(data.items || []).map((i: any) => (
                <div key={i.product_id} className="flex gap-5 items-center">
                  <a
                    href={"/shop?product=" + encodeURIComponent(i.product_id)}
                    className="underline"
                  >
                    View saved product
                  </a>
                  <button
                    className={button}
                    onClick={() =>
                      void run(() =>
                        api("/customer/wishlist/" + i.product_id, {
                          method: "DELETE",
                        }),
                      )
                    }
                  >
                    Remove
                  </button>
                </div>
              ))}
            </>
          )}
          {view === "Security" && (
            <button
              className={button}
              onClick={() =>
                edit(
                  "Change password",
                  [
                    f("currentPassword", "password", "Current password"),
                    f(
                      "password",
                      "password",
                      "New password, at least 8 characters",
                    ),
                  ],
                  {},
                  (b: any) =>
                    send("/customer/password", b).then(() => location.reload()),
                )
              }
            >
              Change password and revoke sessions
            </button>
          )}
          {view === "Privacy" && (
            <>
              <p className="text-xs text-zinc-400">
                Download your personal records or request account deletion.
                Legal transaction retention may apply and will be explained
                during review.
              </p>
              <a
                className={button + " inline-block"}
                href="/api/customer/export"
              >
                Download my data
              </a>
              <button
                className={button + " ml-3"}
                onClick={() =>
                  confirm("Submit an account deletion request?") &&
                  void run(() => send("/customer/privacy", { type: "delete" }))
                }
              >
                Request account deletion
              </button>
            </>
          )}
        </>
      )}
    </section>
  );
}
