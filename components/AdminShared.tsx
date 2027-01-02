import React, { useState } from "react";
import { formatMoney } from "../lib/api";
import PasswordField from "./PasswordField";
export const input =
  "w-full rounded-xl border border-white/10 bg-black/30 px-4 py-3 text-sm text-white outline-none focus:border-amber-500";
export const button =
  "rounded-xl border border-white/10 px-4 py-3 text-xs hover:border-amber-500 disabled:opacity-40";
export const card = "rounded-[28px] border border-white/10 bg-[#101012] p-6";
export type Field = {
  key: string;
  label?: string;
  type?: string;
  options?: { value: string; label: string }[];
};
export const f = (key: string, type = "text", label?: string): Field => ({
  key,
  type,
  label,
});
export const productFields = [
  f("name"),
  f("sku"),
  f("slug"),
  f("description", "textarea"),
  f("price_pence", "money", "Price (GBP)"),
  f("sale_price_pence", "optionalMoney", "Discounted price (GBP)"),
  f("category_id", "category", "Category"),
  f("material"),
  f("dimensions_text", "text", "Display dimensions"),
  f("weight_g", "number", "Parcel weight (g)"),
  f("length_mm", "number", "Length (mm)"),
  f("width_mm", "number", "Width (mm)"),
  f("height_mm", "number", "Height (mm)"),
  f("published", "checkbox"),
  f("featured", "checkbox"),
  f("seo_title"),
  f("seo_description", "textarea"),
];
export function Editor({
  title,
  fields,
  initial = {},
  onSave,
  onClose,
  categories = [],
  children,
  saveDisabled = false,
}: {
  title: string;
  fields: Field[];
  initial?: any;
  onSave: (d: any) => Promise<void>;
  onClose: () => void;
  categories?: any[];
  children?: React.ReactNode;
  saveDisabled?: boolean;
}) {
  const [data, setData] = useState<any>(() =>
      Object.fromEntries(
        fields.map((field) => [
          field.key,
          ["money", "optionalMoney"].includes(field.type || "")
            ? initial[field.key] == null
              ? ""
              : initial[field.key] / 100
            : (initial[field.key] ?? (field.type === "checkbox" ? false : "")),
        ]),
      ),
    ),
    [error, setError] = useState(""),
    [saving, setSaving] = useState(false);
  return (
    <section className={card}>
      <div className="flex justify-between mb-6">
        <h2 className="font-serif text-2xl">{title}</h2>
        <button className={button} onClick={onClose}>
          Close
        </button>
      </div>
      {children}
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          if (saveDisabled) return;
          setSaving(true);
          setError("");
          try {
            const result = { ...data };
            for (const field of fields) {
              if (field.type === "money")
                result[field.key] = Math.round(Number(data[field.key]) * 100);
              if (field.type === "optionalMoney")
                result[field.key] =
                  data[field.key] === ""
                    ? null
                    : Math.round(Number(data[field.key]) * 100);
              if (field.type === "number")
                result[field.key] =
                  data[field.key] === "" ? null : Number(data[field.key]);
            }
            await onSave(result);
            onClose();
          } catch (e) {
            setError((e as Error).message);
          } finally {
            setSaving(false);
          }
        }}
        className="space-y-5"
      >
        {error && (
          <p role="alert" className="text-red-300">
            {error}
          </p>
        )}
        <div className="grid md:grid-cols-2 gap-4">
          {fields.map((field) => (
            <label
              key={field.key}
              className={
                "text-xs text-zinc-400 " +
                (field.type === "textarea" ? "md:col-span-2" : "")
              }
            >
              {field.label || field.key.replaceAll("_", " ")}
              {field.type === "checkbox" ? (
                <input
                  type="checkbox"
                  className="ml-4"
                  checked={Boolean(data[field.key])}
                  onChange={(e) =>
                    setData({ ...data, [field.key]: e.target.checked })
                  }
                />
              ) : field.type === "textarea" ? (
                <textarea
                  className={input + " mt-2 min-h-36"}
                  value={data[field.key]}
                  onChange={(e) =>
                    setData({ ...data, [field.key]: e.target.value })
                  }
                />
              ) : field.options || field.type === "category" ? (
                <select
                  className={input + " mt-2"}
                  value={data[field.key]}
                  onChange={(e) =>
                    setData({ ...data, [field.key]: e.target.value })
                  }
                >
                  <option value="">Choose...</option>
                  {(field.type === "category"
                    ? categories.map((c) => ({ value: c.id, label: c.name }))
                    : field.options || []
                  ).map((x) => (
                    <option value={x.value} key={x.value}>
                      {x.label}
                    </option>
                  ))}
                </select>
              ) : field.type === "password" ? (
                <PasswordField
                  className={input + " mt-2"}
                  value={data[field.key]}
                  minLength={8}
                  autoComplete={
                    field.key === "currentPassword"
                      ? "current-password"
                      : "new-password"
                  }
                  onChange={(e) =>
                    setData({ ...data, [field.key]: e.target.value })
                  }
                />
              ) : (
                <input
                  className={input + " mt-2"}
                  type={
                    field.type === "password"
                      ? "password"
                      : ["number", "money", "optionalMoney"].includes(
                            field.type || "",
                          )
                        ? "number"
                        : field.type === "date"
                          ? "date"
                          : "text"
                  }
                  step={
                    ["money", "optionalMoney"].includes(field.type || "")
                      ? "0.01"
                      : "1"
                  }
                  min={
                    ["number", "money", "optionalMoney"].includes(
                      field.type || "",
                    )
                      ? "0"
                      : undefined
                  }
                  value={data[field.key]}
                  onChange={(e) =>
                    setData({ ...data, [field.key]: e.target.value })
                  }
                />
              )}
            </label>
          ))}
        </div>
        <button
          className={button + " bg-amber-500 text-black"}
          disabled={saving || saveDisabled}
        >
          {saving ? "Saving..." : "Save changes"}
        </button>
        {saveDisabled && (
          <p className="text-xs text-amber-300">
            Save or discard product image changes before saving product details.
          </p>
        )}
      </form>
    </section>
  );
}
export function Table({
  records,
  columns,
  action,
}: {
  records: any[];
  columns: string[];
  action?: (r: any) => React.ReactNode;
}) {
  return (
    <div className={card + " overflow-x-auto"}>
      <table className="w-full text-left text-xs min-w-[600px]">
        <thead>
          <tr>
            {columns.map((k) => (
              <th className="p-3 text-zinc-500" key={k}>
                {k.replaceAll("_", " ")}
              </th>
            ))}
            {action && <th className="p-3">Actions</th>}
          </tr>
        </thead>
        <tbody>
          {records.map((r, i) => (
            <tr key={r.id || r.code || i} className="border-t border-white/5">
              {columns.map((k) => (
                <td key={k} className="p-3 max-w-xs break-words">
                  {k.endsWith("_pence")
                    ? r[k] == null
                      ? "Not recorded"
                      : formatMoney(r[k])
                    : typeof r[k] === "object"
                      ? String(r[k]?.name || "")
                      : String(r[k] ?? "?")}
                </td>
              ))}
              {action && (
                <td className="p-3">
                  <div className="flex flex-wrap gap-2">{action(r)}</div>
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
      {!records.length && <p className="p-5 text-zinc-500">No records yet.</p>}
    </div>
  );
}
