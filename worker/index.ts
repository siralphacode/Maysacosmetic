import { microsoftRoutes } from "./microsoft.ts";
import { shippingRoutes } from "./shipping.ts";
import type { Context, Env } from "./types.ts";
import {
  HttpError,
  assertMutation,
  escapeHtml,
  future,
  id,
  json,
  one,
  rows,
  secure,
  sql,
  timestamp,
} from "./core.ts";
import { authRoutes } from "./auth.ts";
import { commerceRoutes, products } from "./commerce.ts";
import { paymentRoutes } from "./payments.ts";
import { adminRoutes } from "./admin.ts";
import { customerRoutes } from "./customer.ts";
import { mediaRoutes } from "./media.ts";
import { reportRoutes } from "./reports.ts";
import { businessRoutes } from "./business.ts";
const allowedStatic =
  /\.(?:js|css|png|jpg|jpeg|webp|ico|svg|woff2?|webmanifest|mp4)$/i;
async function seo(c: Context): Promise<Response | null> {
  if (c.host !== "store" || c.request.method !== "GET") return null;
  const p = c.url.pathname;
  if (p === "/robots.txt")
    return new Response(
      "User-agent: *\nAllow: /\nDisallow: /api/\nDisallow: /checkout\nDisallow: /portal\nDisallow: /auth/\nDisallow: /admin\nDisallow: /ADMINMC\nSitemap: " +
        c.env.STOREFRONT_ORIGIN +
        "/sitemap.xml\n",
      {
        headers: {
          "Content-Type": "text/plain; charset=utf-8",
          "Cache-Control": "public, max-age=300",
        },
      },
    );
  if (p === "/sitemap.xml") {
    const ps = await products(c),
      links = [
        "/",
        "/shop",
        "/summer-offer",
        "/about",
        "/news",
        "/return-policy",
        "/privacy-policy",
        "/terms-and-conditions",
        ...ps.map((x) => "/products/" + x.slug),
      ];
    return new Response(
      '<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' +
        links
          .map(
            (l) =>
              "<url><loc>" +
              escapeHtml(c.env.STOREFRONT_ORIGIN + l) +
              "</loc></url>",
          )
          .join("") +
        "</urlset>",
      {
        headers: {
          "Content-Type": "application/xml; charset=utf-8",
          "Cache-Control": "public, max-age=300",
        },
      },
    );
  }
  if (p === "/google-merchant-feed.xml" || p === "/google-merchant-feed.php") {
    const ps = await products(c);
    return new Response(
      '<?xml version="1.0" encoding="UTF-8"?><rss version="2.0" xmlns:g="http://base.google.com/ns/1.0"><channel><title>MAYSA COSMETIC</title><link>' +
        c.env.STOREFRONT_ORIGIN +
        "</link><description>MAYSA product catalog</description>" +
        ps
          .map(
            (x) =>
              "<item><g:id>" +
              escapeHtml(x.sku) +
              "</g:id><g:title>" +
              escapeHtml(x.name) +
              "</g:title><g:description>" +
              escapeHtml(x.description) +
              "</g:description><g:link>" +
              c.env.STOREFRONT_ORIGIN +
              "/products/" +
              x.slug +
              "</g:link><g:image_link>" +
              escapeHtml(c.env.STOREFRONT_ORIGIN + x.image) +
              "</g:image_link><g:availability>" +
              (x.status === "In Stock" ? "in_stock" : "out_of_stock") +
              "</g:availability><g:price>" +
              (x.price_pence / 100).toFixed(2) +
              " GBP</g:price>" +
              (x.sale_price_pence !== null
                ? "<g:sale_price>" +
                  (x.sale_price_pence / 100).toFixed(2) +
                  " GBP</g:sale_price>"
                : "") +
              "<g:brand>Maysa Cosmetic</g:brand><g:mpn>" +
              escapeHtml(x.sku) +
              "</g:mpn><g:condition>new</g:condition></item>",
          )
          .join("") +
        "</channel></rss>",
      {
        headers: {
          "Content-Type": "application/xml; charset=utf-8",
          "Cache-Control": "public, max-age=300",
        },
      },
    );
  }
  return null;
}
export async function handle(request: Request, env: Env): Promise<Response> {
  let c: Context | undefined;
  try {
    const url = new URL(request.url);
    const origins = [env.STOREFRONT_ORIGIN, env.AUTH_ORIGIN, env.ADMIN_ORIGIN];
    const enforceHttps =
      env.APP_ENV === "production" && url.protocol === "http:";
    const index = origins.indexOf(
      enforceHttps ? "https://" + url.host : url.origin,
    );
    if (index < 0) return secure(json({ message: "Unknown host." }, 421));
    if (enforceHttps)
      return secure(
        new Response(null, {
          status: 308,
          headers: { Location: origins[index] + url.pathname + url.search },
        }),
      );
    c = {
      request,
      url,
      env,
      host: (["store", "auth", "admin"] as const)[index],
      requestId: id(),
    };
    if (!env.SESSION_SECRET || env.SESSION_SECRET.length < 32)
      return secure(
        json({ message: "Server security configuration is incomplete." }, 503),
        c,
      );
    if (request.method === "OPTIONS")
      return secure(new Response(null, { status: 204 }), c);
    assertMutation(c);
    if (
      (c.host !== "admin" &&
        /^\/(?:api\/admin|ADMINMC|adminmaysa|admin)(?:\/|$)/i.test(
          url.pathname,
        )) ||
      (c.host === "admin" &&
        url.pathname !== "/api/auth/config" &&
        /^\/api\/(?:customer|orders|checkout|cart|catalog|auth)(?:\/|$)/.test(
          url.pathname,
        ))
    )
      return secure(json({ message: "Not found." }, 404), c);
    if (url.pathname === "/api/health" && request.method === "GET") {
      await one(c, "SELECT 1 AS ok");
      return secure(json({ ok: true }), c);
    }
    if (env.PREVIEW_MODE === "true" && url.pathname === "/robots.txt")
      return secure(
        new Response("User-agent: *\nDisallow: /\n", {
          headers: { "Content-Type": "text/plain" },
        }),
        c,
      );
    const publicSeo = await seo(c);
    if (publicSeo) return secure(publicSeo, c);
    if (
      /\.php(?:\/|$)/i.test(url.pathname) ||
      /^\/(?:\.env|\.git|laravel|database|migrations|seeds|worker|node_modules|maysa-.*private)/i.test(
        url.pathname,
      )
    )
      return secure(
        json({ message: "This legacy resource is not published." }, 410),
        c,
      );
    for (const route of [
      authRoutes,
      commerceRoutes,
      paymentRoutes,
      adminRoutes,
      customerRoutes,
      mediaRoutes,
      reportRoutes,
      businessRoutes,
      shippingRoutes,
      microsoftRoutes,
    ]) {
      const result = await route(c);
      if (result) return secure(result, c);
    }
    if (url.pathname.startsWith("/api/"))
      return secure(json({ message: "Not found." }, 404), c);
    if (!["GET", "HEAD"].includes(request.method))
      return secure(json({ message: "Method not allowed." }, 405), c);
    if (
      c.host !== "store" &&
      ["/robots.txt", "/sitemap.xml"].includes(url.pathname)
    )
      return secure(
        new Response("User-agent: *\nDisallow: /\n", {
          headers: { "Content-Type": "text/plain" },
        }),
        c,
      );
    if (c.host !== "store" && url.pathname === "/sw.js")
      return secure(
        new Response(
          "self.addEventListener('install',()=>self.skipWaiting());self.addEventListener('activate',e=>e.waitUntil((async()=>{for(const key of await caches.keys())if(key.startsWith('maysa-public-'))await caches.delete(key);await self.registration.unregister();})()));",
          {
            headers: {
              "Content-Type": "application/javascript",
              "Cache-Control": "no-store",
            },
          },
        ),
        c,
      );
    if (
      allowedStatic.test(url.pathname) ||
      ["/sw.js", "/offline.html"].includes(url.pathname)
    ) {
      const response = await env.ASSETS.fetch(request);
      return secure(response, c);
    }
    let valid =
      c.host === "admin"
        ? ["/", "/login", "/dashboard"].includes(url.pathname)
        : c.host === "auth"
          ? [
              "/",
              "/login",
              "/register",
              "/forgot",
              "/forgot-password",
              "/reset",
              "/reset-password",
              "/verify",
            ].includes(url.pathname)
          : [
              "/",
              "/shop",
              "/summer-offer",
              "/checkout",
              "/portal",
              "/affiliate",
              "/about",
              "/about-us",
              "/news",
              "/seo",
              "/maysa-cosmetic-seo-guide",
              "/return-policy",
              "/terms-and-conditions",
              "/privacy-policy",
              "/maysacosmetic-uk-maysa-velvet-makeup-bags",
              "/open-house-makeup-bag",
              "/international-shipping-maysa",
              "/mirror-cosmetic-bags",
            ].includes(url.pathname) ||
            /^\/news\/[a-z0-9-]+$/.test(url.pathname);
    let product: any = null;
    if (c.host === "store" && url.pathname.startsWith("/products/")) {
      product = (await products(c)).find(
        (p) => p.slug === decodeURIComponent(url.pathname.slice(10)),
      );
      valid = Boolean(product);
    }
    if (!valid)
      return secure(
        new Response(
          '<!doctype html><html lang="en"><meta charset="utf-8"><title>Page not found | MAYSA COSMETIC</title><body style="background:#0b0b0c;color:white;font-family:Arial;padding:10vw"><h1>Page not found</h1><a style="color:white" href="/">Return to MAYSA COSMETIC</a></body></html>',
          {
            status: 404,
            headers: { "Content-Type": "text/html; charset=utf-8" },
          },
        ),
        c,
      );
    const asset = await env.ASSETS.fetch(
      new Request(url.origin + "/index.html", { method: request.method }),
    );
    if (request.method === "HEAD") return secure(asset, c);
    let html = await asset.text();
    html = html.replace(
      "<head>",
      '<head><meta name="maysa-surface" content="' + c.host + '">',
    );
    if (env.PREVIEW_MODE === "true")
      html = html.replace(
        /<body([^>]*)>/,
        '<body$1><div role="note" style="position:fixed;bottom:12px;left:50%;transform:translateX(-50%);z-index:999999;max-width:75vw;border-radius:12px;background:#78350f;color:white;text-align:center;padding:10px;font:12px Arial">MAYSA preview — use test information only. Real payments are disabled.</div>',
      );
    if (product) {
      const title = product.seo_title || product.name + " | MAYSA COSMETIC",
        description = product.seo_description || product.description,
        canonical = env.STOREFRONT_ORIGIN + "/products/" + product.slug;
      html = html
        .replace(
          /<title>[\s\S]*?<\/title>/,
          "<title>" + escapeHtml(title) + "</title>",
        )
        .replace(
          /<meta name="description"[^>]*>/,
          '<meta name="description" content="' + escapeHtml(description) + '">',
        )
        .replace(
          /<link rel="canonical"[^>]*>/,
          '<link rel="canonical" href="' + escapeHtml(canonical) + '">',
        )
        .replace(
          /<meta property="og:(title|description|url|image)"[^>]*>/g,
          (_tag, key) =>
            '<meta property="og:' +
            key +
            '" content="' +
            escapeHtml(
              (
                {
                  title,
                  description,
                  url: canonical,
                  image: env.STOREFRONT_ORIGIN + product.image,
                } as any
              )[key],
            ) +
            '">',
        );
      const structured = {
        "@context": "https://schema.org",
        "@type": "Product",
        name: product.name,
        sku: product.sku,
        description,
        image: env.STOREFRONT_ORIGIN + product.image,
        brand: { "@type": "Brand", name: "MAYSA COSMETIC" },
        offers: {
          "@type": "Offer",
          price: product.price.toFixed(2),
          priceCurrency: "GBP",
          url: canonical,
          availability:
            "https://schema.org/" +
            (product.status === "In Stock" ? "InStock" : "OutOfStock"),
        },
      };
      const breadcrumbs = {
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        itemListElement: [
          {
            "@type": "ListItem",
            position: 1,
            name: "Home",
            item: env.STOREFRONT_ORIGIN,
          },
          {
            "@type": "ListItem",
            position: 2,
            name: "Shop",
            item: env.STOREFRONT_ORIGIN + "/shop",
          },
          {
            "@type": "ListItem",
            position: 3,
            name: product.name,
            item: canonical,
          },
        ],
      };
      html = html.replace(
        "</head>",
        '<script type="application/ld+json">' +
          JSON.stringify([structured, breadcrumbs]).replaceAll("<", "\\u003c") +
          "</script></head>",
      );
    }
    return secure(
      new Response(html, {
        headers: {
          "Content-Type": "text/html; charset=utf-8",
          "Cache-Control": "no-cache",
        },
      }),
      c,
    );
  } catch (error) {
    const expected = error instanceof HttpError;
    const status = expected
      ? error.status
      : /UNIQUE constraint failed|mc_token_receipts|INVALID_ORDER_TRANSITION/.test(
            String(error),
          )
        ? 409
        : 500;
    const message = expected
      ? error.message
      : status === 409
        ? "This record changed or already exists. Reload and retry."
        : "Service unavailable. Please retry or contact support with the request ID.";
    return secure(
      json(
        {
          message,
          code: expected ? error.code : "SERVICE_ERROR",
          requestId: c?.requestId,
        },
        status,
      ),
      c,
    );
  }
}
export default {
  fetch: handle,
  async scheduled(_event: unknown, env: Env) {
    const c = {
      env,
      request: new Request(env.STOREFRONT_ORIGIN),
      url: new URL(env.STOREFRONT_ORIGIN),
      host: "store",
      requestId: id(),
    } as Context;
    const now = timestamp();
    await env.DB.batch([
      sql(
        c,
        "UPDATE mc_orders SET status='expired',updated_at=? WHERE status='pending_payment' AND expires_at<? AND NOT EXISTS(SELECT 1 FROM mc_payments p WHERE p.order_id=mc_orders.id AND (p.provider_order_id IS NOT NULL OR p.status IN('capturing','completed','review')))",
        now,
        now,
      ),
      sql(c, "DELETE FROM mc_rate_limits WHERE expires_at<?", now),
      sql(
        c,
        "DELETE FROM mc_sessions WHERE expires_at<?",
        new Date(Date.now() - 30 * 86400000).toISOString(),
      ),
    ]);
  },
};
