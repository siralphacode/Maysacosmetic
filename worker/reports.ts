import type { Context } from "./types.ts";
import {
  admin,
  escapeHtml,
  fail,
  json,
  money,
  one,
  rows,
  session,
} from "./core.ts";
import { orderDetail, setting } from "./commerce.ts";
export const csvCell = (value: unknown) => {
  let s = String(value ?? "");
  if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
  return '"' + s.replaceAll('"', '""') + '"';
};
export async function reportRoutes(c: Context): Promise<Response | null> {
  const p = c.url.pathname;
  if (
    p === "/api/admin/reports" &&
    c.host === "admin" &&
    c.request.method === "GET"
  ) {
    await admin(c, "reports:read");
    const from =
        c.url.searchParams.get("from") ||
        new Date(Date.now() - 30 * 86400000).toISOString().slice(0, 10),
      to =
        c.url.searchParams.get("to") || new Date().toISOString().slice(0, 10);
    if (
      !/^\d{4}-\d{2}-\d{2}$/.test(from) ||
      !/^\d{4}-\d{2}-\d{2}$/.test(to) ||
      Number.isNaN(Date.parse(from)) ||
      Number.isNaN(Date.parse(to)) ||
      from > to ||
      Date.parse(to) - Date.parse(from) > 3660 * 86400000
    )
      fail(422, "Choose a valid date range of at most ten years.");
    const start = from + "T00:00:00.000Z",
      end = new Date(Date.parse(to) + 86400000).toISOString();
    const period = c.url.searchParams.get("period") || "daily",
      formats: Record<string, string> = {
        daily: "%Y-%m-%d",
        weekly: "%Y-W%W",
        monthly: "%Y-%m",
        annual: "%Y",
      };
    if (!formats[period]) fail(422, "Invalid reporting period.");
    const sales = (await one(
      c,
      "SELECT COUNT(*) AS orders,COALESCE(SUM(subtotal_pence),0) AS gross_sales_pence,COALESCE(SUM(discount_pence),0) AS discounts_pence,COALESCE(SUM(shipping_pence),0) AS shipping_revenue_pence,COALESCE(SUM(total_pence),0) AS receipts_pence,COALESCE(SUM(vat_pence),0) AS included_vat_pence FROM mc_orders WHERE paid_at>=? AND paid_at<?",
      start,
      end,
    ))!;
    const refunds = (await one(
      c,
      "SELECT COALESCE(SUM(r.amount_pence),0) AS amount,COALESCE(CAST(round(SUM(r.amount_pence*1.0*(o.subtotal_pence-o.discount_pence)/o.total_pence)) AS INTEGER),0) AS product_amount FROM mc_refunds r JOIN mc_orders o ON o.id=r.order_id WHERE r.status='completed' AND r.updated_at>=? AND r.updated_at<?",
      start,
      end,
    ))!;
    const expense = (await one(
      c,
      "SELECT COALESCE(SUM(expense_pence),0) AS known_pence,SUM(CASE WHEN expense_pence IS NULL THEN 1 ELSE 0 END) AS unknown_count FROM mc_shipments WHERE created_at>=? AND created_at<?",
      start,
      end,
    ))!;
    const series = await rows(
      c,
      "SELECT strftime('" +
        formats[period] +
        "',paid_at) AS period,COUNT(*) AS orders,SUM(total_pence) AS receipts_pence,SUM(subtotal_pence-discount_pence) AS product_sales_pence FROM mc_orders WHERE paid_at>=? AND paid_at<? GROUP BY period ORDER BY period",
      start,
      end,
    );
    const best = await rows(
      c,
      "SELECT i.product_id,i.name,SUM(i.quantity) AS quantity,SUM(i.quantity*i.unit_price_pence-i.discount_pence) AS revenue_pence FROM mc_order_items i JOIN mc_orders o ON o.id=i.order_id WHERE o.paid_at>=? AND o.paid_at<? GROUP BY i.product_id ORDER BY revenue_pence DESC LIMIT 20",
      start,
      end,
    );
    const customerCounts = await one(
      c,
      "SELECT COUNT(*) AS new_customers FROM mc_customers WHERE created_at>=? AND created_at<?",
      start,
      end,
    );
    const returning = await one(
      c,
      "SELECT COUNT(DISTINCT customer_id) AS returning_customers FROM mc_orders o WHERE paid_at>=? AND paid_at<? AND EXISTS(SELECT 1 FROM mc_orders earlier WHERE earlier.customer_id=o.customer_id AND earlier.paid_at<o.paid_at)",
      start,
      end,
    );
    const report = {
      from,
      to,
      period,
      ...sales,
      refunds_pence: refunds.amount,
      product_refunds_pence: refunds.product_amount,
      net_sales_pence:
        sales.gross_sales_pence -
        sales.discounts_pence -
        refunds.product_amount,
      average_order_value_pence: sales.orders
        ? Math.round(sales.receipts_pence / sales.orders)
        : 0,
      shipping_expenses_known_pence: expense.known_pence,
      shipping_expenses_unknown_count: expense.unknown_count || 0,
      ...customerCounts,
      ...returning,
      series,
      bestSelling: best,
      lowStock: await rows(
        c,
        "SELECT v.id,v.sku,p.name,i.on_hand,i.reserved,i.low_stock_threshold,i.verified_at FROM mc_inventory i JOIN mc_variants v ON v.id=i.variant_id JOIN mc_products p ON p.id=v.product_id WHERE i.on_hand-i.reserved<=i.low_stock_threshold OR i.verified_at IS NULL ORDER BY i.on_hand-i.reserved LIMIT 100",
      ),
      abandonedCarts: (await one(
        c,
        "SELECT COUNT(*) AS count FROM mc_carts WHERE converted_at IS NULL AND updated_at<? AND updated_at>=? AND EXISTS(SELECT 1 FROM mc_cart_items WHERE cart_id=mc_carts.id)",
        new Date(Date.now() - 86400000).toISOString(),
        start,
      ))!.count,
      orderStatuses: await rows(
        c,
        "SELECT status,COUNT(*) AS count FROM mc_orders WHERE created_at>=? AND created_at<? GROUP BY status",
        start,
        end,
      ),
      paymentStatuses: await rows(
        c,
        "SELECT status,COUNT(*) AS count FROM mc_payments WHERE created_at>=? AND created_at<? GROUP BY status",
        start,
        end,
      ),
      definition:
        "GBP integer pence. Gross product sales before discounts on paid_at; completed refunds by updated_at. Net sales excludes shipping, before tax extraction. Shipping expenses show only recorded costs. No estimated profit. Abandoned carts: nonempty, inactive for 24 hours.",
    };
    if (c.url.searchParams.get("format") === "csv") {
      const table = [
        ["Metric", "Value"],
        ...Object.entries(report).filter(
          ([, v]) => typeof v === "number" || typeof v === "string",
        ),
      ];
      return new Response(
        table.map((row) => row.map(csvCell).join(",")).join("\r\n"),
        {
          headers: {
            "Content-Type": "text/csv; charset=utf-8",
            "Content-Disposition":
              'attachment; filename="maysa-report-' + from + "-" + to + '.csv"',
            "Cache-Control": "no-store",
          },
        },
      );
    }
    return json(report);
  }
  const invoice = p.match(
    /^\/api\/(customer|admin)\/orders\/([\w-]+)\/invoice$/,
  );
  if (invoice && c.request.method === "GET") {
    if (invoice[1] === "admin") await admin(c, "customers:read");
    else {
      if (c.host !== "store") fail(404, "Not found.");
      const u = (await session(c))!;
      if (
        !(await one(
          c,
          "SELECT id FROM mc_orders WHERE id=? AND customer_id=?",
          invoice[2],
          u.id,
        ))
      )
        fail(404, "Order not found.");
    }
    const o = await orderDetail(c, invoice[2]),
      site = await setting(c, "site", {}),
      a = o.billing_address;
    const e = escapeHtml;
    return new Response(
      '<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Invoice ' +
        e(o.id) +
        "</title><style>body{font:16px Arial;margin:40px;color:#171717}table{width:100%;border-collapse:collapse}td,th{padding:12px;border-bottom:1px solid #ddd;text-align:left}@media print{button{display:none}}</style><h1>MAYSA COSMETIC</h1><p>" +
        e(site.companyName || "Maysa Cosmetic Ltd") +
        "<br>" +
        e(site.address || "") +
        "</p><h2>Order invoice " +
        e(o.id) +
        "</h2><p>Status: " +
        e(o.status) +
        "<br>Date: " +
        e(o.created_at) +
        "</p><p>" +
        e(a.firstName + " " + a.lastName) +
        "<br>" +
        e(a.line1) +
        "<br>" +
        e(a.city + " " + a.postcode) +
        "</p><table><thead><tr><th>Product</th><th>Quantity</th><th>Unit GBP</th><th>Line GBP</th></tr></thead><tbody>" +
        o.items
          .map(
            (i: any) =>
              "<tr><td>" +
              e(i.name) +
              "<br>" +
              e(i.sku) +
              "</td><td>" +
              i.quantity +
              "</td><td>" +
              money(i.unit_price_pence) +
              "</td><td>" +
              money(i.unit_price_pence * i.quantity - i.discount_pence) +
              "</td></tr>",
          )
          .join("") +
        "</tbody></table><p>Discount GBP " +
        money(o.discount_pence) +
        "<br>Shipping GBP " +
        money(o.shipping_pence) +
        "<br>Included VAT GBP " +
        money(o.vat_pence) +
        "<br><strong>Total GBP " +
        money(o.total_pence) +
        "</strong></p><p>Use your browser Print / Save as PDF to download this invoice.</p></html>",
      {
        headers: {
          "Content-Type": "text/html; charset=utf-8",
          "Cache-Control": "no-store",
          "X-Robots-Tag": "noindex",
        },
      },
    );
  }
  return null;
}
