import React, { useContext, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowLeft,
  MapPin,
  Package,
  CheckCircle2,
  ShieldCheck,
} from "lucide-react";
import { AuthContext } from "../App";
import { api, send, formatMoney, signIn } from "../lib/api";
import { readCheckoutDraft, clearCheckoutDraft } from "../lib/checkoutDraft";
declare global {
  interface Window {
    paypal?: any;
  }
}
const input =
  "w-full rounded-2xl border border-white/10 bg-black px-4 py-3 text-sm outline-none focus:border-white";
const emptyAddress = {
  firstName: "",
  lastName: "",
  company: "",
  line1: "",
  line2: "",
  city: "",
  region: "",
  postcode: "",
  country: "GB",
  phone: "",
  instructions: "",
};
function AddressForm({
  value,
  onChange,
  label,
}: {
  value: any;
  onChange: (v: any) => void;
  label: string;
}) {
  return (
    <section className="space-y-5">
      <h2 className="font-serif text-xl flex items-center gap-2">
        <MapPin size={18} />
        {label}
      </h2>
      <div className="grid md:grid-cols-2 gap-3">
        {Object.keys(emptyAddress).map((key) => (
          <label
            className={
              "text-xs text-zinc-400 " +
              (key === "instructions" ? "md:col-span-2" : "")
            }
            key={key}
          >
            {
              (
                {
                  firstName: "First name",
                  lastName: "Last name",
                  company: "Company (optional)",
                  line1: "Address line 1",
                  line2: "Address line 2 (optional)",
                  city: "City",
                  region: "County / region",
                  postcode: "Postcode",
                  country: "Country",
                  phone: "Telephone",
                  instructions: "Delivery instructions (optional)",
                } as any
              )[key]
            }
            {key === "country" ? (
              <select
                className={input + " mt-2"}
                value={value[key]}
                onChange={(e) => onChange({ ...value, [key]: e.target.value })}
              >
                <option value="GB">United Kingdom</option>
              </select>
            ) : (
              <input
                className={input + " mt-2"}
                autoComplete={
                  (
                    {
                      firstName: "given-name",
                      lastName: "family-name",
                      line1: "address-line1",
                      line2: "address-line2",
                      city: "address-level2",
                      region: "address-level1",
                      postcode: "postal-code",
                      phone: "tel",
                    } as any
                  )[key]
                }
                value={value[key] || ""}
                onChange={(e) => onChange({ ...value, [key]: e.target.value })}
              />
            )}
          </label>
        ))}
      </div>
    </section>
  );
}
export default function Checkout() {
  const { user, login } = useContext(AuthContext),
    [draft] = useState(readCheckoutDraft),
    [items, setItems] = useState<any[]>(draft?.items || []),
    [address, setAddress] = useState({ ...emptyAddress }),
    [billing, setBilling] = useState({ ...emptyAddress }),
    [sameBilling, setSameBilling] = useState(true),
    [saveAddress, setSaveAddress] = useState(false),
    [addresses, setAddresses] = useState<any[]>([]),
    [config, setConfig] = useState<any>(null),
    [quote, setQuote] = useState<any>(null),
    [method, setMethod] = useState<string>(draft?.shippingMethod || "standard"),
    [payment, setPayment] = useState("paypal"),
    [coupon, setCoupon] = useState(
      draft?.couponApplied ? draft.couponCode || "" : "",
    ),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false),
    [submitted, setSubmitted] = useState<any>(null),
    [prepared, setPrepared] = useState(false);
  const paypalElement = useRef<HTMLDivElement>(null),
    orderRef = useRef<any>(null),
    key = useRef(crypto.randomUUID()),
    payloadRef = useRef<any>(null),
    paypalRef = useRef<any>(null);
  useEffect(() => {
    void api("/checkout/config")
      .then(setConfig)
      .catch((e) => setError(e.message));
    if (user)
      void api("/customer/addresses")
        .then((r) => {
          setAddresses(r.addresses);
          const a = r.addresses.find((a: any) => a.is_default);
          if (a) setAddress(mapAddress(a));
        })
        .catch((e) => setError(e.message));
    if (!draft?.items.length)
      void api("/cart")
        .then((r) => setItems(r.items.filter((i: any) => i.product)))
        .catch((e) => setError(e.message));
  }, [user?.id]);
  const payload = () => ({
    items: items.map((i) => ({
      variantId:
        i.variantId ||
        i.product.variantId ||
        i.product.variants?.[0]?.id ||
        i.product.sku,
      quantity: i.quantity,
    })),
    couponCode: coupon,
    shippingAddress: address,
    billingAddress: sameBilling ? address : billing,
    shippingMethodId: method,
    paymentMethod: payment,
  });
  const invalidate = () => {
    setQuote(null);
    orderRef.current = null;
    key.current = crypto.randomUUID();
  };
  const review = async () => {
    setBusy(true);
    setError("");
    try {
      if (!user) {
        signIn("/checkout");
        return;
      }
      const q = await send("/checkout/quote", payload());
      setQuote(q);
      setMethod(q.shippingMethod.id);
      payloadRef.current = {
        ...payload(),
        shippingMethodId: q.shippingMethod.id,
      };
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };
  const create = async () => {
    if (orderRef.current) return orderRef.current;
    if (!payloadRef.current)
      throw new Error("Review delivery and totals first.");
    if (saveAddress)
      await send("/customer/addresses", { ...address, isDefault: false });
    const r = await send("/orders", payloadRef.current, "POST", {
      "Idempotency-Key": key.current,
    });
    orderRef.current = r.order;
    setPrepared(true);
    return r.order;
  };
  const finish = async (order: any) => {
    setSubmitted(order);
    clearCheckoutDraft();
    await send("/cart", { items: [] }, "PUT").catch(() => {});
    login();
  };
  useEffect(() => {
    if (
      !quote ||
      payment !== "paypal" ||
      !config?.paypalConfigured ||
      !paypalElement.current
    )
      return;
    let stopped = false;
    let buttons: any;
    const load = async () => {
      if (!window.paypal)
        await new Promise<void>((resolve, reject) => {
          let script = document.querySelector<HTMLScriptElement>(
            "script[data-maysa-paypal-sdk]",
          );
          if (script) {
            script.addEventListener("load", () => resolve(), { once: true });
            script.addEventListener(
              "error",
              () => reject(new Error("PayPal unavailable")),
              { once: true },
            );
            return;
          }
          script = document.createElement("script");
          script.dataset.maysaPaypalSdk = "true";
          script.src =
            "https://www.paypal.com/sdk/js?client-id=" +
            encodeURIComponent(config.paypalClientId) +
            "&currency=GBP&intent=capture";
          script.onload = () => resolve();
          script.onerror = () =>
            reject(new Error("PayPal unavailable. Please retry later."));
          document.head.append(script);
        });
      if (stopped || !paypalElement.current) return;
      buttons = window.paypal.Buttons({
        style: { color: "black", shape: "pill", label: "paypal", height: 48 },
        createOrder: async () => {
          setBusy(true);
          setError("");
          try {
            const o = await create();
            const p = await send("/orders/" + o.id + "/paypal", {});
            paypalRef.current = p.id;
            return p.id;
          } finally {
            setBusy(false);
          }
        },
        onApprove: async (data: any) => {
          setBusy(true);
          try {
            if (!orderRef.current || data.orderID !== paypalRef.current)
              throw new Error("Payment approval reference mismatch.");
            const result = await send(
              "/orders/" + orderRef.current.id + "/capture",
              {},
            );
            await finish(result.order);
          } catch (e) {
            setError(
              (e as Error).message +
                " Keep your order reference: " +
                (orderRef.current?.id || ""),
            );
          } finally {
            setBusy(false);
          }
        },
        onCancel: () => {
          setBusy(false);
          setError(
            "Payment was cancelled. Your pending order is retained; no payment success has been recorded. You can retry PayPal.",
          );
        },
        onError: () => {
          setBusy(false);
          setError(
            "PayPal could not finish. Any captured payment will be reconciled against the stored order. Please retry or contact support.",
          );
        },
      });
      await buttons.render(paypalElement.current);
    };
    void load().catch((e) => setError(e.message));
    return () => {
      stopped = true;
      void buttons?.close?.().catch(() => {});
    };
  }, [quote, payment, config]);
  if (!items.length)
    return (
      <div className="p-16 text-center min-h-screen space-y-6">
        <Package className="mx-auto" />
        <h1 className="font-serif text-3xl">Your cart is empty</h1>
        <Link to="/shop" className="underline">
          Explore products
        </Link>
      </div>
    );
  if (submitted)
    return (
      <div className="min-h-screen p-8 py-24">
        <div className="max-w-2xl mx-auto rounded-[36px] bg-[#101012] border border-white/10 p-10 space-y-7 text-center">
          <CheckCircle2 className="mx-auto" size={48} />
          <h1 className="font-serif text-3xl">
            {submitted.status === "paid"
              ? "Payment confirmed"
              : "Order awaiting bank payment"}
          </h1>
          <p>Your order is saved securely. Reference: {submitted.id}</p>
          <p>Total: {formatMoney(submitted.total_pence)}</p>
          {submitted.status === "pending_payment" && config?.bank?.enabled && (
            <p>
              {config.bank.accountHolder} ? {config.bank.sortCode} ?{" "}
              {config.bank.accountNumber}. Use the order ID as your transfer
              reference.
            </p>
          )}
          <Link
            className="inline-block rounded-full bg-white text-black px-8 py-3"
            to="/portal"
          >
            View orders and tracking
          </Link>
        </div>
      </div>
    );
  return (
    <div className="min-h-screen bg-black px-6 py-12 text-white">
      <div className="max-w-7xl mx-auto space-y-8">
        <Link className="inline-flex gap-2 text-zinc-400 text-sm" to="/shop">
          <ArrowLeft size={16} />
          Back to products
        </Link>
        <h1 className="font-serif text-3xl">Checkout details</h1>
        {error && (
          <p
            role="alert"
            className="rounded-xl border border-red-500/20 bg-red-950/30 p-4"
          >
            {error}
          </p>
        )}
        {!user && (
          <button
            onClick={() => signIn("/checkout")}
            className="rounded-full bg-white text-black px-6 py-3"
          >
            Sign in to complete checkout
          </button>
        )}
        {user && !user.emailVerified && (
          <p className="bg-amber-500/10 p-4 rounded-xl">
            Verify your email before checkout.{" "}
            <a className="underline" href="/auth/start?manage=1">
              Open secure account
            </a>
          </p>
        )}
        {config && !config.checkoutEnabled && (
          <p className="bg-amber-500/10 p-4 rounded-xl">
            Checkout is awaiting final business configuration. Browsing remains
            available.
          </p>
        )}
        <div className="grid lg:grid-cols-12 gap-8">
          <section className="lg:col-span-7 space-y-6">
            <div className="rounded-[34px] bg-[#101012] border border-white/10 p-7 space-y-4">
              {items.map((i: any) => (
                <div
                  className="flex items-center gap-4"
                  key={i.variantId || i.product.id}
                >
                  <img
                    src={i.product.image}
                    alt={i.product.name}
                    className="w-20 h-20 rounded-xl object-cover"
                  />
                  <div>
                    <h2>{i.product.name}</h2>
                    <p className="text-xs text-zinc-500">
                      {i.product.sku} - Quantity {i.quantity}
                    </p>
                  </div>
                  <span className="ml-auto">
                    {formatMoney(
                      Math.round(i.product.price * 100) * i.quantity,
                    )}
                  </span>
                </div>
              ))}
            </div>
            <fieldset
              disabled={prepared || busy}
              className="space-y-6 disabled:opacity-70"
            >
              <div className="rounded-[34px] bg-[#101012] border border-white/10 p-7 space-y-5">
                {addresses.length > 0 && (
                  <label className="block text-xs">
                    Saved address
                    <select
                      className={input + " mt-2"}
                      onChange={(e) => {
                        const a = addresses.find(
                          (a) => a.id === e.target.value,
                        );
                        if (a) {
                          setAddress(mapAddress(a));
                          invalidate();
                        }
                      }}
                    >
                      <option value="">Enter a new address</option>
                      {addresses.map((a) => (
                        <option key={a.id} value={a.id}>
                          {a.first_name} {a.last_name} ? {a.line1}, {a.postcode}
                        </option>
                      ))}
                    </select>
                  </label>
                )}
                <AddressForm
                  value={address}
                  onChange={(v) => {
                    setAddress(v);
                    invalidate();
                  }}
                  label="Recipient address"
                />
                <label className="text-xs flex gap-3">
                  <input
                    type="checkbox"
                    checked={saveAddress}
                    onChange={(e) => setSaveAddress(e.target.checked)}
                  />
                  Save this address
                </label>
                <label className="text-xs flex gap-3">
                  <input
                    type="checkbox"
                    checked={sameBilling}
                    onChange={(e) => {
                      setSameBilling(e.target.checked);
                      invalidate();
                    }}
                  />
                  Billing address matches delivery
                </label>
                {!sameBilling && (
                  <AddressForm
                    value={billing}
                    onChange={(v) => {
                      setBilling(v);
                      invalidate();
                    }}
                    label="Billing address"
                  />
                )}
              </div>
              <div className="rounded-[34px] bg-[#101012] border border-white/10 p-7 space-y-4">
                <h2 className="font-serif text-xl">Discount and payment</h2>
                <input
                  className={input}
                  value={coupon}
                  placeholder="Discount code, optional"
                  onChange={(e) => {
                    setCoupon(e.target.value.toUpperCase());
                    invalidate();
                  }}
                />
                <select
                  className={input}
                  value={payment}
                  onChange={(e) => {
                    setPayment(e.target.value);
                    invalidate();
                  }}
                >
                  <option value="paypal">PayPal</option>
                  {config?.bank?.enabled && (
                    <option value="bank">Bank transfer</option>
                  )}
                </select>
                <button
                  className="rounded-full bg-white px-6 py-3 text-black text-xs"
                  onClick={() => void review()}
                  disabled={busy || !user}
                >
                  Review delivery and totals
                </button>
              </div>
            </fieldset>
            {prepared && (
              <p className="text-sm text-zinc-400">
                Order {orderRef.current?.id} is reserved. Payment retries use
                this same order.
              </p>
            )}
          </section>
          <aside className="lg:col-span-5">
            <div className="sticky top-28 rounded-[34px] bg-[#101012] border border-white/10 p-7 space-y-6">
              <h2 className="font-serif text-xl">Order summary</h2>
              {quote ? (
                <>
                  <div className="space-y-3">
                    {[
                      ["Products", quote.subtotalPence],
                      ["Discount", -quote.discountPence],
                      ["Shipping", quote.shippingPence],
                      ["Included VAT", quote.vatPence],
                      ["Total", quote.totalPence],
                    ].map(([label, value]) => (
                      <div key={label} className="flex justify-between">
                        <span>{label}</span>
                        <span>{formatMoney(Number(value))}</span>
                      </div>
                    ))}
                  </div>
                  <label className="block text-xs">
                    Delivery
                    <select
                      disabled={prepared}
                      className={input + " mt-2"}
                      value={method}
                      onChange={async (e) => {
                        const next = e.target.value;
                        setMethod(next);
                        setBusy(true);
                        try {
                          const b = { ...payload(), shippingMethodId: next };
                          const q = await send("/checkout/quote", b);
                          setQuote(q);
                          payloadRef.current = b;
                          key.current = crypto.randomUUID();
                        } catch (e) {
                          setError((e as Error).message);
                          setQuote(null);
                        } finally {
                          setBusy(false);
                        }
                      }}
                    >
                      {quote.shippingMethods.map((x: any) => (
                        <option key={x.id} value={x.id}>
                          {x.name} ? {formatMoney(x.pricePence)}
                        </option>
                      ))}
                    </select>
                  </label>
                  {payment === "paypal" ? (
                    config?.paypalConfigured ? (
                      <div ref={paypalElement} />
                    ) : (
                      <p className="text-amber-300 text-sm">
                        PayPal credentials and verified webhook configuration
                        are required. No payment is available yet.
                      </p>
                    )
                  ) : (
                    <button
                      className="w-full rounded-full bg-white text-black p-4"
                      disabled={busy || !config?.checkoutEnabled}
                      onClick={async () => {
                        setBusy(true);
                        try {
                          await finish(await create());
                        } catch (e) {
                          setError((e as Error).message);
                        } finally {
                          setBusy(false);
                        }
                      }}
                    >
                      Place order awaiting bank payment
                    </button>
                  )}
                  <p className="text-xs text-zinc-500">
                    All payable charges above are calculated by the server.
                    Offline orders and browser redirects never mark payment as
                    successful.
                  </p>
                </>
              ) : (
                <p className="text-sm text-zinc-400">
                  Complete the address and review delivery to see your exact
                  payable amount.
                </p>
              )}
              {busy && <p role="status">Processing securely...</p>}
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
export function mapAddress(a: any) {
  return {
    firstName: a.first_name,
    lastName: a.last_name,
    company: a.company,
    line1: a.line1,
    line2: a.line2,
    city: a.city,
    region: a.region,
    postcode: a.postcode,
    country: a.country,
    phone: a.phone,
    instructions: a.instructions,
  };
}
