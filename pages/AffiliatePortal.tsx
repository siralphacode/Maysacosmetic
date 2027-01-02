import React, { useContext, useEffect, useState } from "react";
import { AuthContext } from "../App";
import { api, send, signIn, formatMoney } from "../lib/api";
export default function AffiliatePortal({
  embedded = false,
}: { embedded?: boolean } = {}) {
  const { user } = useContext(AuthContext),
    [data, setData] = useState<any>(null),
    [coupon, setCoupon] = useState(""),
    [message, setMessage] = useState("");
  const load = () =>
    api("/customer/affiliate")
      .then(setData)
      .catch((e) => setMessage(e.message));
  useEffect(() => {
    if (user) void load();
  }, [user?.id]);
  if (!user)
    return (
      <div className="min-h-screen p-16 text-center space-y-6">
        <h1 className="font-serif text-3xl">Maysa Affiliate</h1>
        <button
          className="rounded-full bg-white text-black px-8 py-3"
          onClick={() => signIn("/affiliate")}
        >
          Sign in to apply
        </button>
      </div>
    );
  const account = data?.account,
    sales = data?.sales || [],
    earned = sales
      .filter((s: any) => s.status === "earned")
      .reduce((n: number, s: any) => n + s.commission_pence, 0);
  return (
    <div
      className={
        embedded ? "affiliate-workspace" : "min-h-screen bg-black p-6 md:p-12"
      }
    >
      <div className="max-w-6xl mx-auto space-y-8">
        <h1 className="font-serif text-4xl">Maysa Affiliate</h1>
        <p className="text-zinc-400 text-sm">
          Share your approved referral link. Commissions are recorded after
          verified payments and reversed on full refunds.
        </p>
        {message && <p role="status">{message}</p>}
        {account ? (
          <>
            <div className="grid md:grid-cols-3 gap-4">
              {[
                ["Status", account.status],
                ["Visits", account.clicks],
                ["Earned commission", formatMoney(earned)],
              ].map(([label, value]) => (
                <div
                  key={label}
                  className="rounded-[28px] border border-white/10 bg-[#101012] p-7"
                >
                  <p className="text-xs text-zinc-500">{label}</p>
                  <p className="font-serif text-2xl mt-3">{value}</p>
                </div>
              ))}
            </div>
            <section className="rounded-[28px] border border-white/10 bg-[#101012] p-7 space-y-4">
              <h2 className="font-serif text-xl">Your referral link</h2>
              <p className="break-all text-sm">
                {location.origin + "/shop?coupon=" + account.coupon_code}
              </p>
              <button
                disabled={account.status !== "active"}
                className="rounded-full bg-white text-black px-6 py-3 text-xs disabled:opacity-40"
                onClick={() =>
                  void navigator.clipboard
                    .writeText(
                      location.origin + "/shop?coupon=" + account.coupon_code,
                    )
                    .then(() => setMessage("Link copied."))
                    .catch(() =>
                      setMessage("Copy the displayed link manually."),
                    )
                }
              >
                Copy approved link
              </button>
            </section>
            <h2 className="font-serif text-xl">Recent orders</h2>
            {sales.length ? (
              sales.map((s: any) => (
                <div
                  key={s.id}
                  className="rounded-xl border border-white/10 p-4 text-xs"
                >
                  {s.order_id} ? {formatMoney(s.amount_pence)} - Commission{" "}
                  {formatMoney(s.commission_pence)} ? {s.status}
                </div>
              ))
            ) : (
              <p className="text-sm text-zinc-500">
                No verified sales yet. Payouts are reviewed manually; no payout
                has been simulated.
              </p>
            )}
          </>
        ) : (
          <form
            className="max-w-xl rounded-[28px] border border-white/10 bg-[#101012] p-7 space-y-5"
            onSubmit={async (e) => {
              e.preventDefault();
              try {
                await send("/customer/affiliate", { coupon });
                setMessage("Application saved for approval.");
                await load();
              } catch (e) {
                setMessage((e as Error).message);
              }
            }}
          >
            <label className="text-xs">
              Choose your coupon
              <input
                className="block mt-3 w-full rounded-xl border border-white/10 bg-black p-3"
                required
                minLength={3}
                maxLength={18}
                pattern="[A-Za-z0-9]+"
                value={coupon}
                onChange={(e) => setCoupon(e.target.value.toUpperCase())}
              />
            </label>
            <button className="rounded-full bg-white text-black px-6 py-3 text-xs">
              Apply
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
