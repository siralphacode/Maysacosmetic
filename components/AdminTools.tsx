import React, { useEffect, useState } from "react";
import { api, send, formatMoney } from "../lib/api";
import { input, button, card, f, Table } from "./AdminShared";
export function ProductTools({
  product,
  edit,
  run,
}: {
  product: any;
  edit: any;
  run: any;
}) {
  const [images, setImages] = useState<any[]>(product.images || []),
    [media, setMedia] = useState<any[]>([]);
  useEffect(() => {
    setImages(product.images || []);
    void api("/admin/media")
      .then((p) =>
        setMedia(
          p.media.filter(
            (m: any) => m.visibility === "public" && m.status === "active",
          ),
        ),
      )
      .catch(() => {});
  }, [product]);
  return (
    <section className={card + " space-y-6"}>
      <h2 className="font-serif text-2xl">{product.name}</h2>
      <button
        className={button}
        onClick={() =>
          edit(
            "Add variant",
            [
              f("sku"),
              f("name"),
              f("colour"),
              f("size"),
              f(
                "price_pence",
                "optionalMoney",
                "Variant price (GBP), blank uses product price",
              ),
              f("weight_g", "number"),
              f("active", "checkbox"),
            ],
            { active: true },
            (b: any) => send("/admin/products/" + product.id + "/variants", b),
          )
        }
      >
        Add variant
      </button>
      <Table
        records={product.variants || []}
        columns={["sku", "name", "colour", "size", "available", "reserved"]}
        action={(r) => (
          <>
            <button
              className={button}
              onClick={() =>
                edit(
                  "Verify inventory",
                  [
                    f("on_hand", "number"),
                    f("low_stock_threshold", "number"),
                    f("reason", "textarea"),
                  ],
                  r,
                  (b: any) => send("/admin/inventory/" + r.id, b, "PUT"),
                )
              }
            >
              Stock
            </button>
            <button
              className={button}
              onClick={() =>
                edit(
                  "Edit variant",
                  [
                    f("sku"),
                    f("name"),
                    f("colour"),
                    f("size"),
                    f("price_pence", "optionalMoney"),
                    f("weight_g", "number"),
                    f("active", "checkbox"),
                  ],
                  r,
                  (b: any) => send("/admin/variants/" + r.id, b, "PUT"),
                )
              }
            >
              Edit
            </button>
          </>
        )}
      />
      <h3>Product images / video</h3>
      <p className="text-xs text-zinc-500">
        The first file is the primary image. Reorder, edit descriptions, then
        save. Upload new files through Media.
      </p>
      {images.map((image, i) => (
        <div
          key={image.id || image.media_id || i}
          className="flex flex-wrap items-center gap-3"
        >
          <a
            href={image.url || image.legacy_url || "/media/" + image.media_id}
            target="_blank"
            rel="noreferrer"
            className="underline"
          >
            Preview {i + 1}
          </a>
          <input
            className={input + " max-w-sm"}
            value={image.alt}
            onChange={(e) =>
              setImages(
                images.map((x, n) =>
                  n === i ? { ...x, alt: e.target.value } : x,
                ),
              )
            }
          />
          <button
            className={button}
            disabled={!i}
            onClick={() => {
              const next = [...images];
              [next[i - 1], next[i]] = [next[i], next[i - 1]];
              setImages(next);
            }}
          >
            Move up
          </button>
          <button
            className={button}
            onClick={() => setImages(images.filter((_, n) => n !== i))}
          >
            Remove
          </button>
        </div>
      ))}
      <select
        className={input}
        value=""
        onChange={(e) => {
          const m = media.find((m) => m.id === e.target.value);
          if (m)
            setImages([
              ...images,
              { media_id: m.id, alt: m.alt, url: "/media/" + m.id },
            ]);
        }}
      >
        <option value="">Add uploaded public media?</option>
        {media.map((m) => (
          <option key={m.id} value={m.id}>
            {m.original_name}
          </option>
        ))}
      </select>
      <button
        className={button + " bg-amber-500 text-black"}
        onClick={() =>
          void run(() =>
            send(
              "/admin/products/" + product.id + "/images",
              {
                images: images.map((i) => ({
                  media_id: i.media_id || null,
                  legacy_url: i.legacy_url || null,
                  alt: i.alt,
                })),
              },
              "PUT",
            ),
          )
        }
      >
        Save image order
      </button>
      <button
        className={button}
        onClick={() =>
          edit(
            "Collections",
            [f("ids", "text", "Collection IDs, comma separated")],
            {},
            (b: any) =>
              send(
                "/admin/products/" + product.id + "/collections",
                {
                  collectionIds: b.ids
                    .split(",")
                    .map((s: string) => s.trim())
                    .filter(Boolean),
                },
                "PUT",
              ),
          )
        }
      >
        Manage collections
      </button>
    </section>
  );
}
export function OrderTools({
  order,
  edit,
  run,
}: {
  order: any;
  edit: any;
  run: any;
}) {
  return (
    <section className={card + " space-y-5"}>
      <h2 className="font-serif text-2xl">Order {order.id}</h2>
      <p>
        Status: {order.status} | {formatMoney(order.total_pence)}
      </p>
      {order.shipping_address && (
        <p>{Object.values(order.shipping_address).join(", ")}</p>
      )}
      <a
        className={button}
        target="_blank"
        rel="noreferrer"
        href={"/api/admin/orders/" + order.id + "/invoice"}
      >
        Invoice / Save PDF
      </a>
      <Table
        records={order.items || []}
        columns={["name", "sku", "quantity", "unit_price_pence"]}
      />
      <div className="flex flex-wrap gap-3">
        <button
          className={button}
          onClick={() =>
            edit(
              "Prepare Evri / InPost handoff",
              [
                {
                  key: "carrier",
                  type: "select",
                  options: [
                    { value: "evri", label: "Evri" },
                    { value: "inpost", label: "InPost" },
                  ],
                },
                f("weightG", "number", "Actual packed weight (g)"),
                f("lengthMm", "number", "Packed length (mm)"),
                f("widthMm", "number", "Packed width (mm)"),
                f("heightMm", "number", "Packed height (mm)"),
                f(
                  "measurementsConfirmed",
                  "checkbox",
                  "I checked the actual packed measurements",
                ),
              ],
              { carrier: "evri" },
              (b: any) =>
                send("/admin/orders/" + order.id + "/fulfillment-plans", b),
            )
          }
        >
          Prepare carrier handoff
        </button>
        {["processing", "packed", "shipped", "delivered", "cancelled"].map(
          (status) => (
            <button
              key={status}
              className={button}
              onClick={() =>
                void run(() =>
                  send("/admin/orders/" + order.id + "/status", { status }),
                )
              }
            >
              {status}
            </button>
          ),
        )}
        <button
          className={button}
          onClick={() =>
            edit(
              "Manual shipment",
              [
                f("carrier"),
                f("tracking_number"),
                f("tracking_url"),
                f("expense_pence", "optionalMoney", "Shipping cost (GBP)"),
                f("label_media_id", "text", "Private label media ID, optional"),
              ],
              {},
              (b: any) => send("/admin/orders/" + order.id + "/shipments", b),
            )
          }
        >
          Record shipment
        </button>
        <button
          className={button}
          onClick={() =>
            edit(
              "Refund payment",
              [
                f("amountPence", "money", "Refund amount (GBP)"),
                f("reason", "textarea"),
              ],
              { amountPence: order.total_pence },
              (b: any) =>
                send("/admin/orders/" + order.id + "/refund", b, "POST", {
                  "Idempotency-Key": crypto.randomUUID(),
                }),
            )
          }
        >
          Refund
        </button>
        {order.payment_method === "bank" && (
          <button
            className={button}
            onClick={() =>
              edit(
                "Confirm received bank payment",
                [f("reference")],
                {},
                (b: any) =>
                  send("/admin/orders/" + order.id + "/confirm-bank", b),
              )
            }
          >
            Confirm bank receipt
          </button>
        )}
      </div>
      <Table
        records={order.history || []}
        columns={["from_status", "to_status", "created_at"]}
      />
      <Table
        records={order.shipments || []}
        columns={["carrier", "tracking_number", "status"]}
      />
      <Table
        records={order.payments || []}
        columns={["provider", "amount_pence", "status", "capture_id"]}
      />
    </section>
  );
}
export function MediaUpload({ onDone }: { onDone: () => Promise<any> }) {
  const [file, setFile] = useState<File | null>(null),
    [visibility, setVisibility] = useState("public"),
    [alt, setAlt] = useState(""),
    [status, setStatus] = useState("");
  return (
    <form
      className={card + " space-y-4"}
      onSubmit={async (e) => {
        e.preventDefault();
        if (!file) return;
        setStatus("Uploading...");
        try {
          await api("/admin/media", {
            method: "POST",
            headers: {
              "Content-Type": file.type,
              "X-File-Name": encodeURIComponent(file.name),
              "X-Media-Visibility": visibility,
              "X-Media-Alt": encodeURIComponent(alt),
            },
            body: file,
          });
          setStatus("Upload verified.");
          setFile(null);
          await onDone();
        } catch (e) {
          setStatus((e as Error).message);
        }
      }}
    >
      <label className="block text-sm">
        Choose image, MP4 or private PDF
        <input
          type="file"
          accept="image/png,image/jpeg,image/webp,video/mp4,application/pdf"
          onChange={(e) => setFile(e.target.files?.[0] || null)}
          className="block mt-3"
        />
      </label>
      <input
        className={input}
        value={alt}
        onChange={(e) => setAlt(e.target.value)}
        placeholder="Alternative text"
      />
      <select
        className={input}
        value={visibility}
        onChange={(e) => setVisibility(e.target.value)}
      >
        <option value="public">Public storefront media</option>
        <option value="private">Private document / label</option>
      </select>
      <button className={button} disabled={!file}>
        Upload
      </button>
      <p role="status" className="text-sm">
        {status}
      </p>
    </form>
  );
}
export function ContentTools({
  data,
  edit,
  run,
}: {
  data: any;
  edit: any;
  run: any;
}) {
  const [slug, setSlug] = useState("about"),
    [title, setTitle] = useState(""),
    [blocks, setBlocks] = useState<any[]>([]);
  useEffect(() => {
    const p = (data.pages || []).find((p: any) => p.slug === slug);
    setTitle(p?.title || "");
    setBlocks(p ? JSON.parse(p.content_json) : []);
  }, [slug, data]);
  return (
    <>
      <section className={card + " space-y-5"}>
        <label>
          Page
          <select
            className={input}
            value={slug}
            onChange={(e) => setSlug(e.target.value)}
          >
            {[
              "about",
              "contact",
              "footer",
              "homepage",
              "privacy-policy",
              "return-policy",
              "terms-and-conditions",
              "shipping-policy",
            ].map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
        </label>
        <input
          className={input}
          placeholder="Page title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />
        {blocks.map((b, i) => (
          <div key={i} className="flex flex-wrap gap-3">
            <select
              value={b.type}
              className={input + " max-w-32"}
              onChange={(e) =>
                setBlocks(
                  blocks.map((x, n) =>
                    i === n ? { ...x, type: e.target.value } : x,
                  ),
                )
              }
            >
              {["paragraph", "heading", "image", "link"].map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
            <textarea
              className={input}
              value={b.text}
              placeholder="Text / image alternative text"
              onChange={(e) =>
                setBlocks(
                  blocks.map((x, n) =>
                    i === n ? { ...x, text: e.target.value } : x,
                  ),
                )
              }
            />
            {["image", "link"].includes(b.type) && (
              <input
                className={input}
                value={b.url || ""}
                placeholder="URL"
                onChange={(e) =>
                  setBlocks(
                    blocks.map((x, n) =>
                      i === n ? { ...x, url: e.target.value } : x,
                    ),
                  )
                }
              />
            )}
            <button
              className={button}
              onClick={() => setBlocks(blocks.filter((_, n) => n !== i))}
            >
              Remove
            </button>
          </div>
        ))}
        <button
          className={button}
          onClick={() =>
            setBlocks([...blocks, { type: "paragraph", text: "" }])
          }
        >
          Add section
        </button>
        <button
          className={button + " ml-3 bg-amber-500 text-black"}
          onClick={() =>
            void run(() =>
              send(
                "/admin/content/" + slug,
                { title, blocks, published: true },
                "PUT",
              ),
            )
          }
        >
          Publish page
        </button>
      </section>
      <button
        className={button}
        onClick={() =>
          edit(
            "Homepage banner",
            [
              f("title"),
              f("body", "textarea"),
              f("media_id"),
              f("link"),
              f("position", "number"),
              f("active", "checkbox"),
            ],
            { link: "/shop", position: 0, active: true },
            (b: any) => send("/admin/banners", b),
          )
        }
      >
        Add banner
      </button>
      <Table
        records={data.banners || []}
        columns={["title", "link", "position", "active"]}
        action={(r) => (
          <button
            className={button}
            onClick={() =>
              edit(
                "Edit banner",
                [
                  f("title"),
                  f("body", "textarea"),
                  f("media_id"),
                  f("link"),
                  f("position", "number"),
                  f("active", "checkbox"),
                ],
                r,
                (b: any) => send("/admin/banners", { ...b, id: r.id }),
              )
            }
          >
            Edit
          </button>
        )}
      />
    </>
  );
}
export function SettingsTools({ data, edit }: { data: any; edit: any }) {
  const site = data.site || {};
  return (
    <section className={card + " space-y-5"}>
      <h2 className="font-serif text-2xl">Company and checkout settings</h2>
      <p className="text-sm text-zinc-400">
        Checkout stays disabled until stock, parcel measurements, delivery
        rates, policies, payment credentials and email delivery have been
        confirmed.
      </p>
      <button
        className={button}
        onClick={() =>
          edit(
            "Company information",
            [
              f("companyName"),
              f("email"),
              f("address", "textarea"),
              f("registrationNumber"),
              f("logo"),
              f("favicon"),
              f("instagram"),
              f("linkedin"),
              f("youtube"),
              f("x"),
            ],
            { ...site, ...site.socialLinks },
            (b: any) => {
              const { instagram, linkedin, youtube, x, ...rest } = b;
              return send(
                "/admin/settings",
                {
                  settings: {
                    site: {
                      ...rest,
                      socialLinks: { instagram, linkedin, youtube, x },
                    },
                  },
                },
                "PUT",
              );
            },
          )
        }
      >
        Edit company, logo & social links
      </button>
      <button
        className={button}
        onClick={() =>
          edit(
            "Checkout and tax",
            [
              f(
                "commerce_enabled",
                "checkbox",
                "Enable checkout after business verification",
              ),
              f(
                "vat_bps",
                "number",
                "VAT basis points, confirm VAT registration",
              ),
            ],
            data,
            (b: any) => send("/admin/settings", { settings: b }, "PUT"),
          )
        }
      >
        Checkout controls
      </button>
      <button
        className={button}
        onClick={() =>
          edit(
            "Bank transfer",
            [
              f("enabled", "checkbox"),
              f("accountHolder"),
              f("accountNumber"),
              f("sortCode"),
              f("bankName"),
            ],
            data.bank_transfer || {},
            (b: any) =>
              send(
                "/admin/settings",
                { settings: { bank_transfer: b } },
                "PUT",
              ),
          )
        }
      >
        Bank details
      </button>
    </section>
  );
}
