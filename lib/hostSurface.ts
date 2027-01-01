export type SiteSurface = "store" | "auth" | "admin";

export function resolveSurface(
  hostname: string,
  serverSurface?: string | null,
): SiteSurface {
  const host = hostname.toLowerCase();
  if (
    host === "ad.maysacosmetic.uk" ||
    host === "ad.localhost" ||
    /^maysacosmetic-admin-preview\.[a-z0-9-]+\.workers\.dev$/.test(host)
  )
    return "admin";
  if (
    host === "auth.maysacosmetic.uk" ||
    host === "auth.localhost" ||
    /^maysacosmetic-auth-preview\.[a-z0-9-]+\.workers\.dev$/.test(host)
  )
    return "auth";
  if (
    host === "maysacosmetic.uk" ||
    host === "localhost" ||
    /^maysacosmetic-preview\.[a-z0-9-]+\.workers\.dev$/.test(host)
  )
    return "store";
  return serverSurface === "admin" || serverSurface === "auth"
    ? serverSurface
    : "store";
}
