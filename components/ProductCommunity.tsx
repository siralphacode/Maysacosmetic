import React, { useContext, useEffect, useState } from "react";
import { AuthContext } from "../App";
import { api, send, signIn } from "../lib/api";
export default function ProductCommunity({ productId }: { productId: string }) {
  const { user } = useContext(AuthContext),
    [reviews, setReviews] = useState<any[]>([]),
    [rating, setRating] = useState(5),
    [content, setContent] = useState(""),
    [message, setMessage] = useState("");
  useEffect(() => {
    void api("/products/" + productId + "/reviews")
      .then((p) => setReviews(p.reviews))
      .catch(() => {});
  }, [productId]);
  return (
    <section className="border-t border-white/10 pt-6 space-y-4">
      <button
        className="rounded-full border border-white/20 px-5 py-3 text-xs"
        onClick={async () => {
          if (!user) {
            signIn("/shop?product=" + productId);
            return;
          }
          try {
            await send("/customer/wishlist/" + productId, {}, "PUT");
            setMessage("Saved to wishlist.");
          } catch (e) {
            setMessage((e as Error).message);
          }
        }}
      >
        Save to wishlist
      </button>
      <h3 className="font-serif text-xl">Customer reviews</h3>
      {reviews.map((r) => (
        <p key={r.id} className="text-sm">
          {r.author} ? {r.rating}/5 ? {r.content}
        </p>
      ))}
      {!reviews.length && (
        <p className="text-xs text-zinc-500">No approved reviews yet.</p>
      )}
      <form
        className="space-y-3"
        onSubmit={async (e) => {
          e.preventDefault();
          if (!user) {
            signIn("/shop?product=" + productId);
            return;
          }
          try {
            await send("/products/" + productId + "/reviews", {
              rating,
              content,
            });
            setMessage("Review submitted for moderation.");
            setContent("");
          } catch (e) {
            setMessage((e as Error).message);
          }
        }}
      >
        <label className="text-xs">
          Your rating
          <select
            value={rating}
            onChange={(e) => setRating(Number(e.target.value))}
            className="ml-3 bg-black border border-white/20 rounded-lg p-2"
          >
            {[5, 4, 3, 2, 1].map((n) => (
              <option key={n}>{n}</option>
            ))}
          </select>
        </label>
        <textarea
          required
          className="block w-full rounded-xl bg-black border border-white/20 p-3 text-sm"
          value={content}
          maxLength={5000}
          onChange={(e) => setContent(e.target.value)}
          placeholder="Share your experience after a verified purchase"
        />
        <button className="text-xs underline">Submit review</button>
      </form>
      {message && (
        <p role="status" className="text-sm">
          {message}
        </p>
      )}
    </section>
  );
}
