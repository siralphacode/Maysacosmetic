import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  ResponsiveContainer,
  CartesianGrid,
  Tooltip,
} from "recharts";
import React, { useEffect, useState } from "react";
import { Menu, X } from "lucide-react";
import { api, send, formatMoney } from "../lib/api";
import { getAdministrator, loginAdmin, logoutAdmin } from "../lib/adminApi";
import Turnstile from "../components/Turnstile";
import ProductImages from "../components/ProductImages";
import {
  Editor,
  Table,
  input,
  button,
  card,
  f,
  productFields,
  type Field,
} from "../components/AdminShared";
import {
  ProductTools,
  OrderTools,
  MediaUpload,
  ContentTools,
  SettingsTools,
} from "../components/AdminTools";
const endpoints: Record<string, string> = {
  Dashboard: "/admin/reports",
  Reports: "/admin/reports",
  Products: "/admin/products",
  Categories: "/admin/categories",
  Collections: "/admin/collections",
  Orders: "/admin/orders",
  Customers: "/admin/customers",
  Media: "/admin/media",
  Content: "/admin/content",
  Settings: "/admin/settings",
  Shipping: "/admin/shipping",
  Coupons: "/admin/coupons",
  Support: "/chat",
  Moderation: "/admin/moderation",
  Documents: "/admin/documents",
  Manufacturers: "/admin/manufacturers",
  "Email Templates": "/admin/email-templates",
  "Email Drafts": "/admin/email-drafts",
  Administrators: "/admin/administrators",
  Privacy: "/admin/privacy",
  "Audit & Security": "/admin/audit",
  Integrations: "/admin/integrations",
  "Email Inbox": "/admin/mailbox",
};
export default function AdminDashboard() {
  const [user, setUser] = useState<any>(null),
    [checked, setChecked] = useState(false),
    [email, setEmail] = useState(""),
    [password, setPassword] = useState(""),
    [challenge, setChallenge] = useState(""),
    [challengeVersion, setChallengeVersion] = useState(0),
    [error, setError] = useState(""),
    [notice, setNotice] = useState(""),
    [view, setView] = useState("Dashboard"),
    [data, setData] = useState<any>({}),
    [categories, setCategories] = useState<any[]>([]),
    [editor, setEditor] = useState<any>(null),
    [imagePending, setImagePending] = useState(false),
    [selected, setSelected] = useState<any>(null),
    [mobile, setMobile] = useState(false),
    [loading, setLoading] = useState(false),
    [search, setSearch] = useState(""),
    [from, setFrom] = useState(
      new Date(Date.now() - 30 * 86400000).toISOString().slice(0, 10),
    ),
    [to, setTo] = useState(new Date().toISOString().slice(0, 10)),
    [period, setPeriod] = useState("daily");
  const load = async () => {
    setLoading(true);
    setError("");
    try {
      const query = ["Dashboard", "Reports"].includes(view)
        ? "?from=" + from + "&to=" + to + "&period=" + period
        : ["Orders", "Customers"].includes(view)
          ? "?search=" + encodeURIComponent(search)
          : "";
      setData(await api(endpoints[view] + query));
      if (view === "Products")
        setCategories((await api("/admin/categories")).records);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    getAdministrator()
      .then(setUser)
      .catch(() => {})
      .finally(() => setChecked(true));
  }, []);
  useEffect(() => {
    if (user) void load();
  }, [user, view, from, to, period]);
  const run = async (fn: () => Promise<any>, message = "Saved.") => {
    try {
      setError("");
      await fn();
      setNotice(message);
      await load();
    } catch (e) {
      setError((e as Error).message);
    }
  };
  const edit = (
    title: string,
    fields: Field[],
    initial: any,
    save: (b: any) => Promise<any>,
  ) =>
    setEditor({
      title,
      fields,
      initial,
      onSave: async (b: any) => {
        await save(b);
        setNotice("Saved.");
        await load();
      },
    });
  const closeEditor = () => {
    if (
      imagePending &&
      !confirm(
        "Discard unsaved gallery changes? Uploaded originals will remain in Media.",
      )
    )
      return false;
    setImagePending(false);
    setEditor(null);
    return true;
  };
  if (!checked)
    return (
      <div className="min-h-screen bg-black text-white p-12">
        Checking administrator session...
      </div>
    );
  if (!user)
    return (
      <div className="min-h-screen bg-black text-white flex items-center justify-center p-6">
        <form
          className={card + " w-full max-w-md space-y-6"}
          onSubmit={async (e) => {
            e.preventDefault();
            try {
              setError("");
              setUser(await loginAdmin(email, password, challenge));
              setPassword("");
            } catch (e) {
              setError((e as Error).message);
            } finally {
              setChallenge("");
              setChallengeVersion((v) => v + 1);
            }
          }}
        >
          <img src="/LOGO.png" alt="MAYSA COSMETIC" className="h-20 mx-auto" />
          <h1 className="font-serif text-3xl text-center">Maysa Admin</h1>
          <p className="text-zinc-400 text-xs">
            Independent administration access
          </p>
          {error && (
            <p role="alert" className="text-red-300">
              {error}
            </p>
          )}
          <label className="block text-xs">
            Email
            <input
              autoComplete="username"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className={input + " mt-2"}
            />
          </label>
          <label className="block text-xs">
            Password
            <input
              autoComplete="current-password"
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className={input + " mt-2"}
            />
          </label>
          <Turnstile onToken={setChallenge} resetKey={challengeVersion} />
          <button className={button + " w-full bg-amber-500 text-black"}>
            Sign in
          </button>
        </form>
      </div>
    );
  return (
    <div className="min-h-screen bg-[#0B0B0C] text-white flex">
      <button
        className="fixed top-3 left-3 z-50 lg:hidden rounded-xl bg-zinc-900 p-3"
        aria-label="Toggle navigation"
        onClick={() => setMobile(!mobile)}
      >
        {mobile ? <X size={18} /> : <Menu size={18} />}
      </button>
      <aside
        className={
          (mobile ? "fixed inset-y-0 left-0 z-40 " : "hidden ") +
          "lg:block w-64 shrink-0 bg-[#101012] border-r border-white/5 p-6 overflow-y-auto lg:sticky lg:top-0 lg:h-screen"
        }
      >
        <img src="/LOGO.png" alt="MAYSA COSMETIC" className="h-12 mb-7" />
        <nav className="space-y-1">
          {Object.keys(endpoints).map((label) => (
            <button
              key={label}
              onClick={() => {
                if (!closeEditor()) return;
                setView(label);
                setData({});
                setSelected(null);
                setEditor(null);
                setMobile(false);
                setSearch("");
              }}
              className={
                "w-full text-left px-4 py-3 rounded-xl text-xs transition " +
                (view === label
                  ? "bg-amber-500 text-black"
                  : "text-zinc-400 hover:bg-white/5 hover:text-white")
              }
            >
              {label}
            </button>
          ))}
        </nav>
        <button
          className={button + " mt-8 w-full"}
          onClick={() =>
            void logoutAdmin()
              .then(() => setUser(null))
              .catch((e) => setError(e.message))
          }
        >
          Sign out
        </button>
      </aside>
      <main className="flex-1 min-w-0 p-6 pt-20 lg:pt-8 md:p-8 space-y-6">
        <header className="flex flex-wrap justify-between gap-4 items-center">
          <div>
            <p className="text-[10px] text-amber-400">
              MAYSA COSMETIC ? {user.role}
            </p>
            <h1 className="font-serif text-3xl mt-2">{view}</h1>
          </div>
          <button className={button} onClick={() => void load()}>
            Refresh
          </button>
        </header>
        {error && (
          <p
            role="alert"
            className="rounded-xl bg-red-950/40 border border-red-500/20 p-4 text-red-200"
          >
            {error}
          </p>
        )}
        {notice && (
          <p role="status" className="text-emerald-300 text-sm">
            {notice}
            <button className="ml-4 underline" onClick={() => setNotice("")}>
              Dismiss
            </button>
          </p>
        )}
        {loading && <p role="status">Loading live records...</p>}
        {editor ? (
          <Editor
            key={editor.title + JSON.stringify(editor.initial)}
            {...editor}
            categories={categories}
            saveDisabled={imagePending}
            children={
              editor.fields === productFields && editor.initial.id ? (
                <ProductImages
                  product={
                    data.products?.find(
                      (p: any) => p.id === editor.initial.id,
                    ) || editor.initial
                  }
                  onSaved={load}
                  onPendingChange={setImagePending}
                />
              ) : undefined
            }
            onClose={closeEditor}
          />
        ) : (
          <>
            {["Dashboard", "Reports"].includes(view) && (
              <>
                <div className="flex flex-wrap gap-3">
                  <label>
                    From
                    <input
                      type="date"
                      className={input}
                      value={from}
                      onChange={(e) => setFrom(e.target.value)}
                    />
                  </label>
                  <label>
                    To
                    <input
                      type="date"
                      className={input}
                      value={to}
                      onChange={(e) => setTo(e.target.value)}
                    />
                  </label>
                  <label>
                    Group
                    <select
                      className={input}
                      value={period}
                      onChange={(e) => setPeriod(e.target.value)}
                    >
                      {["daily", "weekly", "monthly", "annual"].map((x) => (
                        <option key={x}>{x}</option>
                      ))}
                    </select>
                  </label>
                  <a
                    className={button + " self-end"}
                    href={
                      "/api/admin/reports?format=csv&from=" +
                      from +
                      "&to=" +
                      to +
                      "&period=" +
                      period
                    }
                  >
                    Download CSV
                  </a>
                </div>
                <div className="grid md:grid-cols-3 xl:grid-cols-4 gap-4">
                  {[
                    ["Orders", data.orders ?? 0],
                    ["Gross sales", formatMoney(data.gross_sales_pence || 0)],
                    ["Net sales", formatMoney(data.net_sales_pence || 0)],
                    ["Discounts", formatMoney(data.discounts_pence || 0)],
                    ["Refunds", formatMoney(data.refunds_pence || 0)],
                    [
                      "Shipping revenue",
                      formatMoney(data.shipping_revenue_pence || 0),
                    ],
                    [
                      "Recorded shipping expenses",
                      formatMoney(data.shipping_expenses_known_pence || 0),
                    ],
                    [
                      "Average order value",
                      formatMoney(data.average_order_value_pence || 0),
                    ],
                    ["New customers", data.new_customers ?? 0],
                    ["Returning customers", data.returning_customers ?? 0],
                    ["Abandoned carts", data.abandonedCarts ?? 0],
                  ].map(([label, value]) => (
                    <div key={label} className={card}>
                      <p className="text-xs text-zinc-500">{label}</p>
                      <p className="font-serif text-2xl mt-3">{value}</p>
                    </div>
                  ))}
                </div>
                <p className="text-xs text-zinc-500">
                  {data.definition} Unknown shipment expenses:{" "}
                  {data.shipping_expenses_unknown_count || 0}.
                </p>
                <div className={card} style={{ height: 300 }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart
                      data={(data.series || []).map((s: any) => ({
                        ...s,
                        sales: s.receipts_pence / 100,
                      }))}
                    >
                      <CartesianGrid stroke="#27272a" />
                      <XAxis dataKey="period" stroke="#71717a" />
                      <YAxis stroke="#71717a" />
                      <Tooltip />
                      <Line
                        dataKey="sales"
                        stroke="#f59e0b"
                        name="Receipts GBP"
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
                <Table
                  records={data.series || []}
                  columns={[
                    "period",
                    "orders",
                    "receipts_pence",
                    "product_sales_pence",
                  ]}
                />
                <h2>Best-selling products</h2>
                <Table
                  records={data.bestSelling || []}
                  columns={["name", "quantity", "revenue_pence"]}
                />
                <h2>Low stock / awaiting verification</h2>
                <Table
                  records={data.lowStock || []}
                  columns={[
                    "sku",
                    "name",
                    "on_hand",
                    "reserved",
                    "verified_at",
                  ]}
                />
                <div className="grid md:grid-cols-2 gap-4">
                  <Table
                    records={data.orderStatuses || []}
                    columns={["status", "count"]}
                  />
                  <Table
                    records={data.paymentStatuses || []}
                    columns={["status", "count"]}
                  />
                </div>
              </>
            )}
            {view === "Products" && (
              <>
                <button
                  className={button + " bg-amber-500 text-black"}
                  onClick={() =>
                    edit(
                      "Create product",
                      productFields,
                      { published: false, featured: false, price_pence: 0 },
                      (b) => send("/admin/products", b),
                    )
                  }
                >
                  Create product
                </button>
                <Table
                  records={data.products || []}
                  columns={[
                    "name",
                    "sku",
                    "price_pence",
                    "sale_price_pence",
                    "published",
                    "status",
                  ]}
                  action={(r) => (
                    <>
                      <button
                        className={button}
                        onClick={() =>
                          edit("Edit " + r.name, productFields, r, (b) =>
                            send("/admin/products/" + r.id, b, "PUT"),
                          )
                        }
                      >
                        Edit
                      </button>
                      <button className={button} onClick={() => setSelected(r)}>
                        Variants, stock & images
                      </button>
                      <button
                        className={button}
                        onClick={() =>
                          confirm(
                            "Archive product? Existing orders are retained.",
                          ) &&
                          void run(() =>
                            api("/admin/products/" + r.id, {
                              method: "DELETE",
                            }),
                          )
                        }
                      >
                        Archive
                      </button>
                    </>
                  )}
                />
                {selected && (
                  <ProductTools
                    product={
                      data.products?.find((p: any) => p.id === selected.id) ||
                      selected
                    }
                    edit={edit}
                    run={run}
                    onImagesSaved={load}
                  />
                )}
              </>
            )}
            {["Categories", "Collections"].includes(view) && (
              <>
                <button
                  className={button}
                  onClick={() =>
                    edit(
                      "Create " + view.toLowerCase(),
                      [
                        f("name"),
                        f("slug"),
                        f("description", "textarea"),
                        ...(view === "Collections"
                          ? [f("featured", "checkbox")]
                          : []),
                      ],
                      {},
                      (b) => send("/admin/" + view.toLowerCase(), b),
                    )
                  }
                >
                  Create
                </button>
                <Table
                  records={data.records || []}
                  columns={["name", "slug", "description"]}
                  action={(r) => (
                    <button
                      className={button}
                      onClick={() =>
                        edit(
                          "Edit " + r.name,
                          [
                            f("name"),
                            f("slug"),
                            f("description", "textarea"),
                            ...(view === "Collections"
                              ? [f("featured", "checkbox")]
                              : []),
                          ],
                          r,
                          (b) =>
                            send(
                              "/admin/" + view.toLowerCase() + "/" + r.id,
                              b,
                              "PUT",
                            ),
                        )
                      }
                    >
                      Edit
                    </button>
                  )}
                />
              </>
            )}
            {["Orders", "Customers"].includes(view) && (
              <form
                className="flex gap-3"
                onSubmit={(e) => {
                  e.preventDefault();
                  void load();
                }}
              >
                <input
                  className={input}
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder={
                    view === "Orders"
                      ? "Search order ID"
                      : "Search name or email"
                  }
                />
                <button className={button}>Search</button>
              </form>
            )}
            {view === "Orders" && (
              <>
                <Table
                  records={data.orders || []}
                  columns={[
                    "id",
                    "status",
                    "payment_method",
                    "total_pence",
                    "created_at",
                  ]}
                  action={(r) => (
                    <button
                      className={button}
                      onClick={() =>
                        void run(
                          async () =>
                            setSelected(
                              (await api("/admin/orders/" + r.id)).order,
                            ),
                          "Order loaded.",
                        )
                      }
                    >
                      Details
                    </button>
                  )}
                />
                {selected && (
                  <OrderTools order={selected} edit={edit} run={run} />
                )}
              </>
            )}
            {view === "Customers" && (
              <>
                <Table
                  records={data.customers || []}
                  columns={[
                    "name",
                    "email",
                    "status",
                    "email_verified_at",
                    "created_at",
                  ]}
                  action={(r) => (
                    <button
                      className={button}
                      onClick={() =>
                        void run(
                          async () =>
                            setSelected(await api("/admin/customers/" + r.id)),
                          "Customer loaded.",
                        )
                      }
                    >
                      Details
                    </button>
                  )}
                />
                {selected?.customer && (
                  <section className={card + " space-y-5"}>
                    <h2 className="font-serif text-2xl">
                      {selected.customer.name}
                    </h2>
                    <p>{selected.customer.email}</p>
                    <button
                      className={button}
                      onClick={() =>
                        void run(() =>
                          send(
                            "/admin/customers/" + selected.customer.id,
                            {
                              status:
                                selected.customer.status === "banned"
                                  ? "active"
                                  : "banned",
                            },
                            "PUT",
                          ),
                        )
                      }
                    >
                      Change account status
                    </button>
                    <button
                      className={button}
                      onClick={() =>
                        edit(
                          "Add support note",
                          [f("note", "textarea")],
                          {},
                          (b) =>
                            send(
                              "/admin/customers/" +
                                selected.customer.id +
                                "/notes",
                              b,
                            ),
                        )
                      }
                    >
                      Add support note
                    </button>
                    <Table
                      records={selected.addresses || []}
                      columns={[
                        "first_name",
                        "last_name",
                        "line1",
                        "city",
                        "postcode",
                        "country",
                      ]}
                    />
                    <Table
                      records={selected.orders || []}
                      columns={["id", "status", "total_pence", "created_at"]}
                    />
                    <Table
                      records={selected.notes || []}
                      columns={["note", "created_at"]}
                    />
                  </section>
                )}
              </>
            )}
            {view === "Media" && (
              <>
                <MediaUpload onDone={load} />
                <Table
                  records={data.media || []}
                  columns={[
                    "original_name",
                    "mime_type",
                    "byte_size",
                    "visibility",
                    "status",
                    "alt",
                  ]}
                  action={(r) => (
                    <>
                      <a
                        className={button}
                        href={"/media/" + r.id}
                        target="_blank"
                        rel="noreferrer"
                      >
                        Preview
                      </a>
                      <button
                        className={button}
                        onClick={() =>
                          edit("Alternative text", [f("alt")], r, (b) =>
                            send("/admin/media/" + r.id, b, "PUT"),
                          )
                        }
                      >
                        Alt text
                      </button>
                      <button
                        className={button}
                        onClick={() =>
                          confirm("Archive unused media?") &&
                          void run(() =>
                            api("/admin/media/" + r.id, { method: "DELETE" }),
                          )
                        }
                      >
                        Archive
                      </button>
                    </>
                  )}
                />
              </>
            )}
            {view === "Content" && (
              <ContentTools data={data} edit={edit} run={run} />
            )}
            {view === "Settings" && (
              <SettingsTools data={data.settings || {}} edit={edit} />
            )}
            {view === "Shipping" && (
              <>
                <p className="text-sm text-zinc-400">
                  Manual fulfillment is supported. Evri and InPost require
                  official credentials and a tested carrier adapter.
                </p>
                <button
                  className={button}
                  onClick={() =>
                    void run(
                      () => send("/admin/shipping/inpost/test-connection", {}),
                      "InPost stage authentication verified; booking remains disabled.",
                    )
                  }
                >
                  Test InPost stage connection
                </button>
                <button
                  className={button}
                  onClick={() =>
                    edit(
                      "Create shipping zone",
                      [
                        f("id"),
                        f("name"),
                        f("countries", "text", "Countries, comma separated"),
                        f(
                          "excluded_postcode_prefixes",
                          "text",
                          "Excluded postcode prefixes, comma separated",
                        ),
                        f("active", "checkbox"),
                      ],
                      { countries: "GB", active: true },
                      (b) =>
                        send(
                          "/admin/shipping/zones/" + b.id,
                          {
                            ...b,
                            countries: b.countries
                              .split(",")
                              .map((x: string) => x.trim().toUpperCase()),
                            excluded_postcode_prefixes:
                              b.excluded_postcode_prefixes
                                .split(",")
                                .map((x: string) => x.trim())
                                .filter(Boolean),
                          },
                          "PUT",
                        ),
                    )
                  }
                >
                  Add zone
                </button>
                <Table
                  records={data.methods || []}
                  columns={[
                    "name",
                    "provider",
                    "enabled",
                    "base_pence",
                    "max_weight_g",
                    "estimated_days",
                  ]}
                  action={(r) => (
                    <button
                      className={button}
                      onClick={() =>
                        edit(
                          "Shipping " + r.name,
                          [
                            f("name"),
                            f("zone_id"),
                            f("provider"),
                            f("enabled", "checkbox"),
                            f("base_pence", "money", "Base charge (GBP)"),
                            f("per_kg_pence", "money", "Per kg (GBP)"),
                            f(
                              "free_over_pence",
                              "optionalMoney",
                              "Free over (GBP)",
                            ),
                            f("max_weight_g", "number"),
                            f("max_dimension_mm", "number"),
                            f("estimated_days"),
                          ],
                          r,
                          (b) =>
                            send("/admin/shipping/methods/" + r.id, b, "PUT"),
                        )
                      }
                    >
                      Edit
                    </button>
                  )}
                />
              </>
            )}
            {view === "Coupons" && (
              <>
                <button
                  className={button}
                  onClick={() =>
                    edit(
                      "Create coupon",
                      [
                        f("code"),
                        f(
                          "discount_bps",
                          "number",
                          "Basis points (1500 = 15%)",
                        ),
                        f("product_id"),
                        f("minimum_pence", "money"),
                        f("max_uses", "number"),
                        f("starts_at"),
                        f("ends_at"),
                        f("active", "checkbox"),
                      ],
                      { active: true, minimum_pence: 0 },
                      (b) =>
                        send(
                          "/admin/coupons/" + encodeURIComponent(b.code),
                          b,
                          "PUT",
                        ),
                    )
                  }
                >
                  Create coupon
                </button>
                <Table
                  records={data.records || []}
                  columns={[
                    "code",
                    "discount_bps",
                    "product_id",
                    "used_count",
                    "active",
                  ]}
                  action={(r) => (
                    <button
                      className={button}
                      onClick={() =>
                        edit(
                          "Edit coupon",
                          [
                            f("discount_bps", "number"),
                            f("product_id"),
                            f("minimum_pence", "money"),
                            f("max_uses", "number"),
                            f("starts_at"),
                            f("ends_at"),
                            f("active", "checkbox"),
                          ],
                          r,
                          (b) => send("/admin/coupons/" + r.code, b, "PUT"),
                        )
                      }
                    >
                      Edit
                    </button>
                  )}
                />
              </>
            )}
            {view === "Support" && (
              <>
                <Table
                  records={data.threads || []}
                  columns={["name", "last_at", "unread"]}
                  action={(r) => (
                    <button
                      className={button}
                      onClick={() =>
                        void run(
                          async () =>
                            setSelected({
                              ...r,
                              ...(await api(
                                "/chat?customerId=" + r.customer_id,
                              )),
                            }),
                          "Thread loaded.",
                        )
                      }
                    >
                      Open
                    </button>
                  )}
                />
                {selected?.messages && (
                  <section className={card + " space-y-4"}>
                    {selected.messages.map((msg: any) => (
                      <p key={msg.id} className="rounded-xl bg-white/5 p-4">
                        {msg.administrator_id ? "Maysa" : "Customer"}:{" "}
                        {msg.text}
                      </p>
                    ))}
                    <button
                      className={button}
                      onClick={() =>
                        edit("Reply", [f("text", "textarea")], {}, (b) =>
                          send("/chat", {
                            ...b,
                            customerId: selected.customer_id,
                          }),
                        )
                      }
                    >
                      Reply
                    </button>
                  </section>
                )}
              </>
            )}
            {view === "Moderation" && (
              <>
                {["comments", "reviews", "affiliates"].map((kind) => (
                  <section key={kind}>
                    <h2 className="font-serif text-2xl mb-4">{kind}</h2>
                    <Table
                      records={data[kind] || []}
                      columns={
                        kind === "affiliates"
                          ? [
                              "coupon_code",
                              "status",
                              "clicks",
                              "commission_bps",
                            ]
                          : ["content", "status", "created_at"]
                      }
                      action={(r) => (
                        <>
                          {(kind === "affiliates"
                            ? ["active", "disabled"]
                            : ["approved", "rejected"]
                          ).map((status) => (
                            <button
                              key={status}
                              className={button}
                              onClick={() =>
                                void run(() =>
                                  send(
                                    "/admin/moderation/" +
                                      kind +
                                      "/" +
                                      (r.id || r.customer_id),
                                    { status },
                                    "PUT",
                                  ),
                                )
                              }
                            >
                              {status}
                            </button>
                          ))}
                        </>
                      )}
                    />
                  </section>
                ))}
              </>
            )}
            {view === "Documents" && (
              <>
                <button
                  className={button}
                  onClick={() =>
                    edit(
                      "New document",
                      [
                        f("title"),
                        f("subtitle"),
                        f("type"),
                        f("content", "textarea"),
                        f("notes", "textarea"),
                      ],
                      { type: "Company Profile" },
                      (b) => send("/admin/documents", b),
                    )
                  }
                >
                  New document
                </button>
                <Table
                  records={data.records || []}
                  columns={[
                    "title",
                    "number",
                    "status",
                    "version",
                    "updated_at",
                  ]}
                  action={(r) => (
                    <>
                      <button
                        className={button}
                        onClick={() =>
                          edit(
                            "Edit " + r.title,
                            [
                              f("title"),
                              f("subtitle"),
                              f("content", "textarea"),
                              f("notes", "textarea"),
                            ],
                            r,
                            (b) =>
                              send(
                                "/admin/documents/" + r.id,
                                { ...b, version: r.version },
                                "PUT",
                              ),
                          )
                        }
                      >
                        Edit
                      </button>
                      <button
                        className={button}
                        onClick={() =>
                          void run(
                            async () =>
                              setSelected(
                                await api("/admin/documents/" + r.id),
                              ),
                            "Loaded.",
                          )
                        }
                      >
                        Preview & versions
                      </button>
                      {["review", "approve", "archive", "duplicate"].map(
                        (action) => (
                          <button
                            key={action}
                            className={button}
                            onClick={() =>
                              void run(() =>
                                send(
                                  "/admin/documents/" + r.id + "/" + action,
                                  {},
                                ),
                              )
                            }
                          >
                            {action}
                          </button>
                        ),
                      )}
                    </>
                  )}
                />
                {selected?.record && (
                  <section className={card + " print-document space-y-5"}>
                    <button
                      className={button + " print:hidden"}
                      onClick={() => window.print()}
                    >
                      Print / Save PDF
                    </button>
                    <h2 className="font-serif text-3xl">
                      {selected.record.title}
                    </h2>
                    <p className="whitespace-pre-wrap leading-8">
                      {selected.record.content}
                    </p>
                    <Table
                      records={selected.versions || []}
                      columns={["version", "created_at"]}
                    />
                  </section>
                )}
              </>
            )}
            {view === "Manufacturers" && (
              <>
                <button
                  className={button}
                  onClick={() =>
                    edit(
                      "New manufacturer",
                      [
                        f("company_name"),
                        f("website"),
                        f("email"),
                        f("country"),
                        f("contact_name"),
                        f("status"),
                        f("priority"),
                        f("next_follow_up", "date"),
                      ],
                      { status: "new_lead", priority: "medium" },
                      (b) => send("/admin/manufacturers", b),
                    )
                  }
                >
                  New manufacturer
                </button>
                <Table
                  records={data.records || []}
                  columns={[
                    "company_name",
                    "email",
                    "country",
                    "status",
                    "priority",
                    "next_follow_up",
                  ]}
                  action={(r) => (
                    <>
                      <button
                        className={button}
                        onClick={() =>
                          edit(
                            "Edit " + r.company_name,
                            [
                              f("company_name"),
                              f("website"),
                              f("email"),
                              f("country"),
                              f("contact_name"),
                              f("status"),
                              f("priority"),
                              f("next_follow_up", "date"),
                            ],
                            r,
                            (b) =>
                              send("/admin/manufacturers/" + r.id, b, "PUT"),
                          )
                        }
                      >
                        Edit
                      </button>
                      <button
                        className={button}
                        onClick={() =>
                          edit(
                            "Contact",
                            [f("name"), f("email"), f("phone"), f("position")],
                            {},
                            (b) =>
                              send("/admin/manufacturer-contacts", {
                                ...b,
                                manufacturer_id: r.id,
                              }),
                          )
                        }
                      >
                        Add contact
                      </button>
                      <button
                        className={button}
                        onClick={() =>
                          edit(
                            "Follow-up",
                            [f("due_at", "date"), f("note", "textarea")],
                            {},
                            (b) =>
                              send("/admin/follow-ups", {
                                ...b,
                                manufacturer_id: r.id,
                              }),
                          )
                        }
                      >
                        Follow-up
                      </button>
                    </>
                  )}
                />
                <Table
                  records={data.contacts || []}
                  columns={["name", "email", "phone", "position"]}
                />
                <Table
                  records={data.followUps || []}
                  columns={["due_at", "note", "status"]}
                  action={(r) => (
                    <button
                      className={button}
                      onClick={() =>
                        void run(() =>
                          send(
                            "/admin/follow-ups/" + r.id,
                            { status: "completed" },
                            "PUT",
                          ),
                        )
                      }
                    >
                      Complete
                    </button>
                  )}
                />
              </>
            )}
            {view === "Email Templates" && (
              <>
                <button
                  className={button}
                  onClick={() =>
                    edit(
                      "Email template",
                      [f("name"), f("subject"), f("body", "textarea")],
                      {},
                      (b) => send("/admin/email-templates", b),
                    )
                  }
                >
                  New template
                </button>
                <Table
                  records={data.records || []}
                  columns={["name", "subject", "version"]}
                  action={(r) => (
                    <button
                      className={button}
                      onClick={() =>
                        edit(
                          "Edit template",
                          [f("name"), f("subject"), f("body", "textarea")],
                          r,
                          (b) =>
                            send("/admin/email-templates", { ...b, id: r.id }),
                        )
                      }
                    >
                      Edit
                    </button>
                  )}
                />
              </>
            )}
            {view === "Email Drafts" && (
              <>
                <p className="text-sm text-zinc-400">
                  Connect an authorized Microsoft account in Integrations.
                  Sending requires approval of the current draft and explicit
                  confirmation.
                </p>
                <button
                  className={button}
                  onClick={() =>
                    edit(
                      "Email draft",
                      [f("recipient"), f("subject"), f("body", "textarea")],
                      {},
                      (b) => send("/admin/email-drafts", b),
                    )
                  }
                >
                  New draft
                </button>
                <Table
                  records={data.records || []}
                  columns={["recipient", "subject", "status", "version"]}
                  action={(r) => (
                    <>
                      <button
                        className={button}
                        onClick={() =>
                          edit(
                            "Edit draft",
                            [
                              f("recipient"),
                              f("subject"),
                              f("body", "textarea"),
                            ],
                            r,
                            (b) =>
                              send("/admin/email-drafts", { ...b, id: r.id }),
                          )
                        }
                      >
                        Edit
                      </button>
                      {["review", "approve", "send"].map((action) => (
                        <button
                          key={action}
                          className={button}
                          onClick={() =>
                            void run(() =>
                              action === "send"
                                ? confirm(
                                    "Send this approved email to " +
                                      r.recipient +
                                      "?",
                                  )
                                  ? send(
                                      "/admin/email-drafts/" +
                                        r.id +
                                        "/" +
                                        action,
                                      { confirmed: true },
                                    )
                                  : Promise.resolve()
                                : send(
                                    "/admin/email-drafts/" +
                                      r.id +
                                      "/" +
                                      action,
                                    {},
                                  ),
                            )
                          }
                        >
                          {action}
                        </button>
                      ))}
                    </>
                  )}
                />
              </>
            )}
            {view === "Administrators" && (
              <>
                <button
                  className={button}
                  onClick={() =>
                    edit(
                      "Create administrator",
                      [
                        f("name"),
                        f("email"),
                        f("password", "password"),
                        {
                          key: "role",
                          options: [
                            "administrator",
                            "manager",
                            "editor",
                            "viewer",
                          ].map((value) => ({ value, label: value })),
                        },
                      ],
                      { role: "viewer" },
                      (b) => send("/admin/administrators", b),
                    )
                  }
                >
                  Create account
                </button>
                <Table
                  records={data.records || []}
                  columns={["name", "email", "role", "status"]}
                  action={(r) => (
                    <button
                      className={button}
                      onClick={() =>
                        edit(
                          "Account permissions",
                          [
                            {
                              key: "role",
                              options: [
                                "administrator",
                                "manager",
                                "editor",
                                "viewer",
                              ].map((value) => ({ value, label: value })),
                            },
                            {
                              key: "status",
                              options: ["active", "disabled"].map((value) => ({
                                value,
                                label: value,
                              })),
                            },
                          ],
                          r,
                          (b) =>
                            send("/admin/administrators/" + r.id, b, "PUT"),
                        )
                      }
                    >
                      Permissions
                    </button>
                  )}
                />
              </>
            )}
            {view === "Privacy" && (
              <Table
                records={data.requests || []}
                columns={["id", "customer_id", "type", "status", "created_at"]}
                action={(r) => (
                  <button
                    className={button}
                    onClick={() =>
                      edit(
                        "Resolve privacy request",
                        [
                          {
                            key: "status",
                            options: ["completed", "rejected"].map((value) => ({
                              value,
                              label: value,
                            })),
                          },
                          f(
                            "note",
                            "textarea",
                            "Fulfillment / retention explanation",
                          ),
                        ],
                        {},
                        (b) => send("/admin/privacy/" + r.id, b, "PUT"),
                      )
                    }
                  >
                    Resolve
                  </button>
                )}
              />
            )}
            {view === "Audit & Security" && (
              <>
                <Table
                  records={data.records || []}
                  columns={["action", "entity", "entity_id", "created_at"]}
                />
                <Table
                  records={data.security || []}
                  columns={["event", "request_id", "created_at"]}
                />
              </>
            )}
            {view === "Email Inbox" && (
              <Table
                records={data.messages || []}
                columns={["subject", "receivedDateTime", "bodyPreview"]}
              />
            )}
            {view === "Integrations" && (
              <a
                className={button + " inline-block"}
                href="/api/admin/microsoft/start"
              >
                Connect Microsoft Outlook
              </a>
            )}
            {view === "Integrations" && (
              <section className={card + " space-y-4"}>
                {Object.entries(data).map(([key, value]) => (
                  <p key={key}>
                    {key}:{" "}
                    {typeof value === "boolean"
                      ? value
                        ? "Configured; external verification required"
                        : "Not configured"
                      : String(value)}
                  </p>
                ))}
              </section>
            )}
          </>
        )}
      </main>
    </div>
  );
}
