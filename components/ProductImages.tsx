import React, { useEffect, useState } from "react";
import { api, send } from "../lib/api";
import { button, input } from "./AdminShared";

type Image = {
  id?: string;
  media_id?: string | null;
  legacy_url?: string | null;
  url?: string;
  alt?: string;
  mime_type?: string;
};
const accept = "image/jpeg,image/png,image/webp,video/mp4";
const keyOf = (image: Image) => image.media_id || image.legacy_url;

export default function ProductImages({
  product,
  onSaved,
  onPendingChange,
}: {
  product: { id: string; name: string; images?: Image[] };
  onSaved?: () => Promise<unknown>;
  onPendingChange?: (pending: boolean) => void;
}) {
  const [images, setImages] = useState<Image[]>(product.images || []);
  const [media, setMedia] = useState<any[]>([]);
  const [busy, setBusy] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [error, setError] = useState("");
  const [status, setStatus] = useState("");
  useEffect(() => {
    setImages(product.images || []);
    setDirty(false);
    setError("");
  }, [product.id, product.images]);
  useEffect(() => {
    setStatus("");
  }, [product.id]);
  useEffect(() => {
    onPendingChange?.(dirty || busy);
  }, [dirty, busy, onPendingChange]);
  useEffect(() => {
    if (!dirty && !busy) return;
    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty, busy]);
  useEffect(() => {
    let active = true;
    void api("/admin/media")
      .then((p) => {
        if (active)
          setMedia(
            p.media.filter(
              (m: any) =>
                m.visibility === "public" &&
                m.status === "active" &&
                !m.hidden &&
                /^(image\/|video\/mp4)/.test(m.mime_type),
            ),
          );
      })
      .catch((e) => {
        if (active) setError("Media library could not be loaded: " + e.message);
      });
    return () => {
      active = false;
    };
  }, [product.id]);
  function change(next: Image[]) {
    setImages(next);
    setDirty(true);
    setStatus("");
  }
  async function upload(files: File[], replace?: number) {
    if (!files.length || busy) return;
    if (replace == null && images.length + files.length > 20) {
      setError(
        "A product can have at most 20 images/videos. Remove some files or choose fewer uploads.",
      );
      return;
    }
    setBusy(true);
    setError("");
    const next = [...images],
      failures: string[] = [];
    let uploaded = 0;
    for (const [index, file] of files.entries()) {
      setStatus(`Uploading ${index + 1} of ${files.length}: ${file.name}`);
      try {
        const mime =
          file.type ||
          (
            {
              jpg: "image/jpeg",
              jpeg: "image/jpeg",
              png: "image/png",
              webp: "image/webp",
              mp4: "video/mp4",
            } as Record<string, string>
          )[file.name.split(".").pop()!.toLowerCase()];
        if (!accept.split(",").includes(mime))
          throw Error("Use JPEG, PNG, WebP or MP4.");
        if (
          !file.size ||
          file.size > (mime.startsWith("image/") ? 10 : 25) * 1024 * 1024
        )
          throw Error(
            mime.startsWith("image/")
              ? "Image limit is 10 MB."
              : "Video limit is 25 MB.",
          );
        const result = await api("/admin/media", {
          method: "POST",
          headers: {
            "Content-Type": mime,
            "X-File-Name": encodeURIComponent(file.name),
            "X-Media-Visibility": "public",
            "X-Media-Alt": encodeURIComponent(
              replace == null
                ? product.name
                : images[replace].alt || product.name,
            ),
          },
          body: file,
        });
        const m = result.media;
        if (next.some((image, n) => n !== replace && image.media_id === m.id))
          throw Error("This file is already in this product gallery.");
        const image: Image = {
          media_id: m.id,
          url: "/media/" + m.id,
          mime_type: m.mime_type,
          alt:
            replace == null
              ? product.name
              : images[replace].alt || product.name,
        };
        if (replace == null) next.push(image);
        else next[replace] = image;
        setMedia((current) =>
          current.some((item) => item.id === m.id) ? current : [m, ...current],
        );
        uploaded++;
      } catch (e) {
        failures.push(file.name + ": " + (e as Error).message);
      }
    }
    if (uploaded) change(next);
    setError(failures.join("\n"));
    setStatus(
      uploaded
        ? `${uploaded} file(s) uploaded. Click Save product images to publish these changes.`
        : "No gallery changes were made.",
    );
    setBusy(false);
  }
  async function save() {
    setBusy(true);
    setError("");
    setStatus("");
    try {
      await send(
        "/admin/products/" + product.id + "/images",
        {
          images: images.map((image) => ({
            media_id: image.media_id || null,
            legacy_url: image.legacy_url || null,
            alt: image.alt || "",
          })),
        },
        "PUT",
      );
      setDirty(false);
      try {
        await onSaved?.();
        setStatus("Product images saved to the live catalog.");
      } catch {
        setStatus(
          "Product images saved. Refresh the product list to reload the latest records.",
        );
      }
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <section
      aria-label="Product image gallery"
      className="mb-8 rounded-2xl border border-white/10 bg-black/20 p-5 space-y-4"
    >
      <h3 className="font-serif text-xl">
        Product images ({images.length}/20)
      </h3>
      <p className="text-xs text-zinc-400">
        Add several photos at once, or replace each photo separately. The first
        file is the cover image. Save product images separately from product
        details. Removing a photo here keeps the original in Media.
      </p>
      {error && (
        <p role="alert" className="text-sm text-red-300 whitespace-pre-line">
          {error}
        </p>
      )}
      {status && (
        <p role="status" className="text-sm text-emerald-300">
          {status}
        </p>
      )}
      <fieldset disabled={busy} className="space-y-4 disabled:opacity-60">
        <div className="flex flex-wrap gap-3 items-center">
          <label className={button + " cursor-pointer"}>
            Add photos / video
            <input
              aria-label="Upload multiple product images"
              type="file"
              multiple
              accept={accept}
              className="block mt-2 text-xs max-w-full"
              onChange={(e) => {
                const files = Array.from(e.currentTarget.files || []);
                e.currentTarget.value = "";
                void upload(files);
              }}
            />
          </label>
          <button
            type="button"
            className={button + " bg-amber-500 text-black"}
            disabled={!dirty}
            onClick={() => void save()}
          >
            Save product images
          </button>
          {dirty && (
            <button
              type="button"
              className={button}
              onClick={() => {
                setImages(product.images || []);
                setDirty(false);
                setError("");
                setStatus("");
              }}
            >
              Discard image changes
            </button>
          )}
          {dirty && (
            <span className="text-xs text-amber-300">
              Unsaved gallery changes
            </span>
          )}
        </div>
        {!images.length && (
          <p className="text-sm text-zinc-400">
            This product has no images. Choose files above or select existing
            media below.
          </p>
        )}
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
          {images.map((image, index) => (
            <article
              key={image.id || keyOf(image) || index}
              className="rounded-xl border border-white/10 overflow-hidden"
            >
              <a
                href={
                  image.url || image.legacy_url || "/media/" + image.media_id
                }
                target="_blank"
                rel="noreferrer"
                className="block bg-white/5"
              >
                {image.mime_type?.startsWith("video/") ? (
                  <video
                    src={image.url || "/media/" + image.media_id}
                    controls
                    preload="metadata"
                    className="w-full h-48 object-contain"
                  />
                ) : (
                  <img
                    src={
                      image.url ||
                      image.legacy_url ||
                      "/media/" + image.media_id
                    }
                    alt={image.alt || product.name + " photo " + (index + 1)}
                    className="w-full h-48 object-contain"
                    loading="lazy"
                  />
                )}
              </a>
              <div className="p-3 space-y-3">
                <p className="text-xs text-amber-300">
                  {index === 0 ? "Cover image" : `Photo ${index + 1}`}
                </p>
                <label className="block text-xs text-zinc-400">
                  Image description
                  <input
                    className={input + " mt-1"}
                    value={image.alt || ""}
                    maxLength={255}
                    onChange={(e) =>
                      change(
                        images.map((item, n) =>
                          n === index ? { ...item, alt: e.target.value } : item,
                        ),
                      )
                    }
                  />
                </label>
                <label className={button + " block cursor-pointer"}>
                  Replace this photo
                  <input
                    aria-label={`Replace product image ${index + 1}`}
                    type="file"
                    accept={accept}
                    className="block mt-2 text-xs w-full"
                    onChange={(e) => {
                      const file = e.currentTarget.files?.[0];
                      e.currentTarget.value = "";
                      if (file) void upload([file], index);
                    }}
                  />
                </label>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    className={button}
                    disabled={!index}
                    onClick={() => {
                      const next = [...images];
                      [next[index - 1], next[index]] = [
                        next[index],
                        next[index - 1],
                      ];
                      change(next);
                    }}
                  >
                    Move up
                  </button>
                  <button
                    type="button"
                    className={button}
                    disabled={index === images.length - 1}
                    onClick={() => {
                      const next = [...images];
                      [next[index + 1], next[index]] = [
                        next[index],
                        next[index + 1],
                      ];
                      change(next);
                    }}
                  >
                    Move down
                  </button>
                  <button
                    type="button"
                    className={button + " text-red-300"}
                    onClick={() => change(images.filter((_, n) => n !== index))}
                  >
                    Remove photo
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
        <label className="block text-xs text-zinc-400">
          Add from existing Media
          <select
            aria-label="Add existing product media"
            className={input + " mt-2"}
            value=""
            disabled={images.length >= 20}
            onChange={(e) => {
              const m = media.find((item) => item.id === e.target.value);
              if (m)
                change([
                  ...images,
                  {
                    media_id: m.id,
                    url: "/media/" + m.id,
                    mime_type: m.mime_type,
                    alt: m.alt || product.name,
                  },
                ]);
            }}
          >
            <option value="">Choose an uploaded image or video...</option>
            {media
              .filter((m) => !images.some((image) => image.media_id === m.id))
              .map((m) => (
                <option key={m.id} value={m.id}>
                  {m.original_name}
                </option>
              ))}
          </select>
        </label>
      </fieldset>
    </section>
  );
}
