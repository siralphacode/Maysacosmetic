export async function api<T = any>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const headers = new Headers(options.headers);
  if (
    options.body &&
    typeof options.body === "string" &&
    !headers.has("Content-Type")
  )
    headers.set("Content-Type", "application/json");
  headers.set("Accept", "application/json");
  if (!["GET", "HEAD"].includes(options.method || "GET"))
    headers.set("X-Maysa-Request", "1");
  const response = await fetch(
    path.startsWith("/api/") ? path : "/api" + path,
    { ...options, headers, credentials: "same-origin", cache: "no-store" },
  );
  const payload = await response
    .json()
    .catch(() => ({ message: "Service returned an invalid response." }));
  if (!response.ok) {
    const error = new Error(
      payload.message || "Request failed. Please retry.",
    ) as Error & { status: number; code: string };
    error.status = response.status;
    error.code = payload.code;
    throw error;
  }
  return payload;
}
export const send = <T = any>(
  path: string,
  body: unknown,
  method = "POST",
  headers: HeadersInit = {},
) => api<T>(path, { method, body: JSON.stringify(body), headers });
export const surface = () =>
  document
    .querySelector('meta[name="maysa-surface"]')
    ?.getAttribute("content") ||
  (location.hostname.startsWith("ad.")
    ? "admin"
    : location.hostname.startsWith("auth.")
      ? "auth"
      : "store");
export const signIn = (next = "/portal") => {
  location.href = "/auth/start?next=" + encodeURIComponent(next);
};
export const formatMoney = (pence: number) =>
  new Intl.NumberFormat("en-GB", { style: "currency", currency: "GBP" }).format(
    pence / 100,
  );
