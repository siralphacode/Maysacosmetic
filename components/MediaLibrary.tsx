import React, { useState, useEffect } from "react";
import { api, send } from "../lib/api";
import { button, input, card } from "./AdminShared";
import { MediaUpload } from "./AdminTools";

function MediaCard({
  media,
  files,
  onDone,
}: {
  media: any;
  files: any[];
  onDone: () => Promise<unknown>;
}) {
  const [name, setName] = useState(media.original_name),
    [alt, setAlt] = useState(media.alt || ""),
    [replacement, setReplacement] = useState(""),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [status, setStatus] = useState("");
  async function run(action: () => Promise<unknown>, message: string) {
    setBusy(true);
    setError("");
    setStatus("");
    try {
      await action();
      setStatus(message);
      await onDone();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  useEffect(() => {
    setName(media.original_name);
    setAlt(media.alt || "");
  }, [media.original_name, media.alt]);
  const publicMedia =
    media.visibility === "public" && media.status === "active";
  const apply = (action: string, replacementId?: string) =>
    send(
      "/admin/media/" + media.id + "/usage",
      { action, replacementId },
      "PUT",
    );
  return (
    <article className={card + " min-w-0 space-y-4"}>
      {media.status === "active" ? (
        <div className="rounded-xl bg-white/5 h-48 flex items-center justify-center overflow-hidden">
          {media.hidden ? (
            <p className="text-sm text-amber-300">Removed from website</p>
          ) : media.mime_type.startsWith("image/") ? (
            <img
              src={
                "/media/" +
                media.id +
                "?v=" +
                encodeURIComponent(media.override_updated_at || media.sha256)
              }
              alt={media.alt || media.original_name}
              className="w-full h-full object-contain"
              loading="lazy"
            />
          ) : media.mime_type.startsWith("video/") ? (
            <video
              src={"/media/" + media.id}
              controls
              preload="metadata"
              className="w-full h-full object-contain"
            />
          ) : (
            <a
              href={"/media/" + media.id}
              target="_blank"
              rel="noreferrer"
              className="underline"
            >
              Open private document
            </a>
          )}
        </div>
      ) : (
        <p className="text-amber-300">Archived file</p>
      )}
      <p className="text-xs text-zinc-400 break-words">
        {media.visibility} · {media.mime_type} ·{" "}
        {Math.ceil(media.byte_size / 1024)} KB
        <br />
        {media.product_references || 0} product links ·{" "}
        {media.asset_references || 0} website asset links
        {media.replacement_id ? " · Replaced site-wide" : ""}
      </p>
      {error && (
        <p role="alert" className="text-sm text-red-300">
          {error}
        </p>
      )}
      {status && (
        <p role="status" className="text-sm text-emerald-300">
          {status}
        </p>
      )}
      <fieldset disabled={busy} className="space-y-3 disabled:opacity-50">
        <label className="block text-xs text-zinc-400">
          File name
          <input
            className={input + " mt-1"}
            value={name}
            maxLength={180}
            onChange={(e) => setName(e.target.value)}
          />
        </label>
        <label className="block text-xs text-zinc-400">
          Image description
          <input
            className={input + " mt-1"}
            value={alt}
            maxLength={255}
            onChange={(e) => setAlt(e.target.value)}
          />
        </label>
        <button
          type="button"
          className={button}
          onClick={() =>
            void run(
              () =>
                send(
                  "/admin/media/" + media.id,
                  { alt, original_name: name },
                  "PUT",
                ),
              "Media details saved.",
            )
          }
        >
          Save details
        </button>
        {publicMedia && (
          <>
            <label className={button + " block cursor-pointer"}>
              Upload replacement for all website uses
              <input
                type="file"
                accept={
                  media.mime_type.startsWith("image/")
                    ? "image/png,image/jpeg,image/webp"
                    : "video/mp4"
                }
                className="block text-xs mt-2 max-w-full"
                onChange={(e) => {
                  const file = e.currentTarget.files?.[0];
                  e.currentTarget.value = "";
                  if (!file) return;
                  if (
                    !confirm(
                      "Replace this file everywhere it appears on the website? The original can be restored.",
                    )
                  )
                    return;
                  void run(async () => {
                    if (
                      file.size >
                      (file.type.startsWith("image/") ? 10 : 25) * 1024 * 1024
                    )
                      throw Error(
                        "Images must be at most 10 MB; video at most 25 MB.",
                      );
                    const result = await api("/admin/media", {
                      method: "POST",
                      headers: {
                        "Content-Type": file.type,
                        "X-File-Name": encodeURIComponent(file.name),
                        "X-Media-Visibility": "public",
                        "X-Media-Alt": encodeURIComponent(alt),
                      },
                      body: file,
                    });
                    await apply("replace", result.media.id);
                  }, "Replacement saved for every website use.");
                }}
              />
            </label>
            <label className="block text-xs text-zinc-400">
              Replace with existing media
              <select
                className={input + " mt-1"}
                value={replacement}
                onChange={(e) => setReplacement(e.target.value)}
              >
                <option value="">Choose a replacement...</option>
                {files
                  .filter(
                    (m) =>
                      m.id !== media.id &&
                      m.visibility === "public" &&
                      m.status === "active" &&
                      !m.hidden &&
                      m.mime_type.split("/")[0] ===
                        media.mime_type.split("/")[0],
                  )
                  .map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.original_name}
                    </option>
                  ))}
              </select>
            </label>
            <button
              type="button"
              className={button}
              disabled={!replacement}
              onClick={() => {
                if (confirm("Replace all website uses of this image?"))
                  void run(
                    () => apply("replace", replacement),
                    "Website image replaced.",
                  );
              }}
            >
              Replace everywhere
            </button>
            <div className="flex flex-wrap gap-2">
              {!media.hidden && (
                <button
                  type="button"
                  className={button + " text-red-300"}
                  onClick={() => {
                    if (
                      confirm(
                        "Remove this image from display throughout the website? You can restore it here.",
                      )
                    )
                      void run(
                        () => apply("hide"),
                        "Removed from website display. Original retained.",
                      );
                  }}
                >
                  Remove from website
                </button>
              )}
              {(media.hidden || media.replacement_id) && (
                <button
                  type="button"
                  className={button}
                  onClick={() =>
                    void run(
                      () => apply("restore"),
                      "Original website image restored.",
                    )
                  }
                >
                  Restore original
                </button>
              )}
              <button
                type="button"
                className={button}
                onClick={() =>
                  void run(
                    () => navigator.clipboard.writeText("/media/" + media.id),
                    "Media URL copied. Use it in Products or Content.",
                  )
                }
              >
                Copy media URL
              </button>
            </div>
          </>
        )}
        {media.status === "active" && (
          <button
            type="button"
            className={button}
            onClick={() => {
              if (
                confirm(
                  "Archive this unused file? R2 originals remain recoverable.",
                )
              )
                void run(
                  () => api("/admin/media/" + media.id, { method: "DELETE" }),
                  "Unused media archived.",
                );
            }}
          >
            Archive unused file
          </button>
        )}
      </fieldset>
    </article>
  );
}
export default function MediaLibrary({
  media,
  onDone,
}: {
  media: any[];
  onDone: () => Promise<unknown>;
}) {
  const [search, setSearch] = useState(""),
    [filter, setFilter] = useState("active");
  const visible = media.filter(
    (m) =>
      (filter === "all" || m.status === filter) &&
      [m.original_name, m.alt]
        .join(" ")
        .toLowerCase()
        .includes(search.toLowerCase()),
  );
  return (
    <div className="space-y-6 min-w-0">
      <MediaUpload onDone={onDone} />
      <p className="text-sm text-zinc-400">
        Manage product, slideshow, logo and website images here. Upload new
        media, then choose it in Products or Content. Site-wide replacement
        preserves existing URLs; removal and replacement can be undone with
        Restore original. Private documents stay restricted.
      </p>
      <div className="grid sm:grid-cols-2 gap-3">
        <label className="text-sm">
          Search media
          <input
            className={input + " mt-2"}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </label>
        <label className="text-sm">
          Status
          <select
            className={input + " mt-2"}
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
          >
            <option value="active">Active</option>
            <option value="all">All files</option>
            <option value="archived">Archived</option>
          </select>
        </label>
      </div>
      <p className="text-sm">{visible.length} files</p>
      <div className="grid md:grid-cols-2 2xl:grid-cols-3 gap-5">
        {visible.map((m) => (
          <MediaCard
            key={m.id + ":" + (m.override_updated_at || "") + ":" + m.status}
            media={m}
            files={media}
            onDone={onDone}
          />
        ))}
      </div>
    </div>
  );
}
