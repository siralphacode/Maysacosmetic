export const CHECKOUT_DRAFT_KEY = "maysa_checkout_draft";

export interface CheckoutDraftItem {
  product: {
    id: string;
    name: string;
    sku?: string;
    image: string;
    price: number;
    category?: string;
    desc?: string;
    dimensionsEn?: string;
    materialEn?: string;
  };
  quantity: number;
}

export interface CheckoutDraft {
  items: CheckoutDraftItem[];
  couponCode?: string;
  couponApplied?: boolean;
  shippingMethod?: "standard" | "express" | "nextday";
  createdAt: string;
}

export const saveCheckoutDraft = (draft: CheckoutDraft) => {
  localStorage.setItem(CHECKOUT_DRAFT_KEY, JSON.stringify(draft));
};

export const readCheckoutDraft = (): CheckoutDraft | null => {
  try {
    const raw = localStorage.getItem(CHECKOUT_DRAFT_KEY);
    return raw ? (JSON.parse(raw) as CheckoutDraft) : null;
  } catch {
    return null;
  }
};

export const clearCheckoutDraft = () => {
  localStorage.removeItem(CHECKOUT_DRAFT_KEY);
};
