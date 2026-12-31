import { api, send, surface } from "./api";

export type MaysaUserStatus = "Active" | "Banned";
export type PaymentStatus = "Pending" | "Approved" | "Rejected";
export type PaymentMethod = "Online Gateway" | "Offline Bank Transfer";
export type OrderStatus =
  | "Awaiting Admin Approval"
  | "Preparing"
  | "Dispatched"
  | "Delivered"
  | "Cancelled";

export interface ShippingAddress {
  fullName: string;
  phone: string;
  line1: string;
  line2?: string;
  city: string;
  county: string;
  postcode: string;
  country: "United Kingdom";
}

export interface MaysaUser {
  id: string;
  username: string;
  email: string;
  password?: never;
  emailVerified?: boolean;
  name: string;
  status: MaysaUserStatus;
  createdAt: string;
  shippingAddress?: ShippingAddress;
}

export interface OrderHistoryItem {
  label: string;
  at: string;
}

export interface MaysaOrder {
  id: string;
  trackingCode: string;
  userId: string;
  customer: string;
  email: string;
  productName: string;
  productImage: string;
  sku: string;
  quantity: number;
  subtotal: number;
  shipping: number;
  vat: number;
  total: number;
  shippingMethod: string;
  address: ShippingAddress;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  orderStatus: OrderStatus;
  date: string;
  history: OrderHistoryItem[];
}

export interface MaysaPayment {
  id: string;
  orderId: string;
  userId: string;
  user: string;
  amount: number;
  charge: number;
  method: PaymentMethod;
  status: PaymentStatus;
  date: string;
  reference?: string;
}

let current: MaysaUser | null = null,
  orders: MaysaOrder[] = [],
  payments: MaysaPayment[] = [];
export const getUsers = () => (current ? [current] : []);
export const getOrders = () => orders;
export const getPayments = () => payments;
export const getCurrentUser = () => current;
export const getOrdersForUser = (uid: string) =>
  orders.filter((o) => o.userId === uid);
export const setCurrentUser = (_user: unknown) => {};
export async function refreshCustomer() {
  const result = await api("/auth/me");
  current = result.user;
  if (current && surface() === "store") {
    const addresses = await api("/customer/addresses");
    const saved =
      addresses.addresses.find((a: any) => a.is_default) ||
      addresses.addresses[0];
    if (saved)
      current.shippingAddress = {
        fullName: saved.first_name + " " + saved.last_name,
        phone: saved.phone,
        line1: saved.line1,
        line2: saved.line2,
        city: saved.city,
        county: saved.region,
        postcode: saved.postcode,
        country: "United Kingdom",
      };
    const data = await api("/customer/orders");
    orders = data.orders.map((o: any) => ({
      id: o.id,
      trackingCode: o.shipments[0]?.tracking_number || "Awaiting dispatch",
      userId: current!.id,
      customer: current!.name,
      email: current!.email,
      productName: o.items
        .map((i: any) => i.name + " x" + i.quantity)
        .join(", "),
      productImage: o.items[0]?.image_url || "/LOGO.png",
      sku: o.items[0]?.sku || "",
      quantity: o.items.reduce((s: number, i: any) => s + i.quantity, 0),
      subtotal: o.subtotal_pence / 100,
      shipping: o.shipping_pence / 100,
      vat: o.vat_pence / 100,
      total: o.total_pence / 100,
      shippingMethod: o.shipping_method_id,
      address: {
        fullName:
          o.shipping_address.firstName + " " + o.shipping_address.lastName,
        phone: o.shipping_address.phone,
        line1: o.shipping_address.line1,
        line2: o.shipping_address.line2,
        city: o.shipping_address.city,
        county: o.shipping_address.region,
        postcode: o.shipping_address.postcode,
        country: "United Kingdom",
      },
      paymentMethod:
        o.payment_method === "paypal"
          ? "Online Gateway"
          : "Offline Bank Transfer",
      paymentStatus: o.payments.some((p: any) => p.status === "completed")
        ? "Approved"
        : o.status === "refunded"
          ? "Rejected"
          : "Pending",
      orderStatus: o.status,
      date: o.created_at.slice(0, 10),
      history: o.history.map((h: any) => ({
        label: h.to_status,
        at: h.created_at,
      })),
    }));
    payments = data.orders.flatMap((o: any) =>
      o.payments.map((p: any) => ({
        id: p.id,
        orderId: o.id,
        userId: current!.id,
        user: current!.name,
        amount: p.amount_pence / 100,
        charge: p.fee_pence === null ? 0 : p.fee_pence / 100,
        method:
          p.provider === "paypal" ? "Online Gateway" : "Offline Bank Transfer",
        status: p.status === "completed" ? "Approved" : "Pending",
        date: p.created_at.slice(0, 10),
        reference: p.capture_id || p.provider_order_id || "",
      })),
    );
  } else {
    orders = [];
    payments = [];
  }
  return current;
}
export async function loginUser(
  identity: string,
  password: string,
  turnstileToken?: string,
) {
  await send("/auth/login", { email: identity, password, turnstileToken });
  return refreshCustomer();
}
export async function registerUser(data: {
  username: string;
  email: string;
  password: string;
  name: string;
  turnstileToken?: string;
}) {
  const result = await send("/auth/register", { ...data, acceptTerms: true });
  current = result.user;
  return {
    ok: true as const,
    user: current!,
    verificationEmailSent: result.verificationEmailSent,
  };
}
export async function logoutCurrentUser() {
  await send("/auth/logout", {});
  current = null;
  orders = [];
  payments = [];
}
export async function updateUser(uid: string, patch: Partial<MaysaUser>) {
  if (uid !== current?.id) throw new Error("Please sign in again.");
  if (patch.name) await send("/customer/profile", { name: patch.name }, "PUT");
  if (patch.shippingAddress) {
    const a = patch.shippingAddress,
      parts = a.fullName.trim().split(/\s+/);
    await send("/customer/addresses", {
      firstName: parts.shift() || "",
      lastName: parts.join(" ") || "-",
      line1: a.line1,
      line2: a.line2 || "",
      city: a.city,
      region: a.county,
      postcode: a.postcode,
      country: "GB",
      phone: a.phone,
      company: "",
      instructions: "",
      isDefault: true,
    });
  }
  return refreshCustomer();
}
export const createOrder = (_data: unknown): never => {
  throw new Error("Orders must be created through the validated checkout API.");
};
export const saveUsers = (_data: unknown): never => {
  throw new Error("Use the authenticated server API.");
};
export const saveOrders = saveUsers,
  savePayments = saveUsers,
  updateOrder = saveUsers,
  updatePayment = saveUsers;
