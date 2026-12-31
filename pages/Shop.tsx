import React, { useState, useContext, useMemo, useEffect } from "react";
import {
  Search,
  ArrowRight,
  X,
  CheckCircle2,
  ShieldCheck,
  Heart,
  ShoppingBag,
  Eye,
  Compass,
  Gift,
  ChevronLeft,
  ChevronRight,
  SlidersHorizontal,
  ThumbsUp,
  RotateCcw,
  Sparkles,
  Plus,
  Minus,
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Product } from "../types";
import { AuthContext } from "../App";
import { saveCheckoutDraft } from "../lib/checkoutDraft";

import { api, send, signIn } from "../lib/api";
import ProductCommunity from "../components/ProductCommunity";

interface ExtendedProduct extends Product {
  faName: string;
  sku: string;
  desc: string;
  faDesc: string;
  dimensionsEn: string;
  dimensionsFa: string;
  materialEn: string;
  materialFa: string;
  galleryImages?: string[];
  variantId?: string;
  variants?: any[];
  originalProductId?: string;
}

interface CartItem {
  product: ExtendedProduct;
  quantity: number;
}

const getProductGallery = (product: ExtendedProduct) =>
  Array.from(new Set([product.image, ...(product.galleryImages || [])])).slice(
    0,
    8,
  );

const ITEMS_PER_PAGE = 8;

const Shop: React.FC = () => {
  const { user, login } = useContext(AuthContext);
  const navigate = useNavigate();
  const location = useLocation();

  // Dynamic Bilingual state
  const isFarsi = false;

  const [selectedDept, setSelectedDept] = useState<"all" | "cosmetic-bags">(
    () => {
      localStorage.removeItem("maysa_init_dept");
      return "all";
    },
  );

  // Custom states
  const [selectedProduct, setSelectedProduct] =
    useState<ExtendedProduct | null>(null);
  const [selectedQty, setSelectedQty] = useState(1);
  const [selectedCategory, setSelectedCategory] = useState<string>("All");
  const [searchQuery, setSearchQuery] = useState<string>(
    new URLSearchParams(location.search).get("search") || "",
  );

  // Custom slider filter
  const [priceRange, setPriceRange] = useState<number>(250);
  const [sortOption, setSortOption] = useState<string>("relevance");

  // Pagination
  const [currentPage, setCurrentPage] = useState<number>(1);

  // Product detail and cart states
  const [step, setStep] = useState<"view" | "details">("view");
  const [selectedImage, setSelectedImage] = useState("");
  const [couponCode, setCouponCode] = useState("");
  const [couponApplied, setCouponApplied] = useState(false);
  const [shippingMethod, setShippingMethod] = useState<
    "standard" | "express" | "nextday"
  >("standard");
  const [showSummerOffer, setShowSummerOffer] = useState(false);
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [cartCoupon, setCartCoupon] = useState("");
  const [cartCouponApplied, setCartCouponApplied] = useState(false);
  const [cartNotice, setCartNotice] = useState("");
  const [products, setProducts] = useState<ExtendedProduct[]>([]);
  const [catalogError, setCatalogError] = useState("");
  const [loading, setLoading] = useState(true);
  const [couponInfo, setCouponInfo] = useState<any>(null);
  const [cartCouponInfo, setCartCouponInfo] = useState<any>(null);
  useEffect(() => {
    let live = true;
    const load = () =>
      api("/catalog")
        .then((p) => {
          if (live) {
            setProducts(p.products);
            setCatalogError("");
          }
        })
        .catch((e) => {
          if (live) setCatalogError(e.message);
        })
        .finally(() => {
          if (live) setLoading(false);
        });
    void load();
    const focus = () => void load();
    window.addEventListener("focus", focus);
    const timer = setInterval(focus, 60000);
    void api("/cart")
      .then((p) => {
        if (live)
          setCartItems(
            p.items
              .filter((i: any) => i.product)
              .map((i: any) => ({
                quantity: i.quantity,
                product: {
                  ...i.product,
                  id: i.variantId,
                  variantId: i.variantId,
                  originalProductId: i.product.id,
                },
              })),
          );
      })
      .catch((e) => setCatalogError(e.message));
    return () => {
      live = false;
      window.removeEventListener("focus", focus);
      clearInterval(timer);
    };
  }, []);
  const persistCart = async (next: CartItem[]) => {
    try {
      await send(
        "/cart",
        {
          items: next.map((i) => ({
            variantId:
              i.product.variantId ||
              i.product.variants?.[0]?.id ||
              i.product.sku,
            quantity: i.quantity,
          })),
        },
        "PUT",
      );
      setCartItems(next);
      return true;
    } catch (e) {
      setCatalogError((e as Error).message);
      return false;
    }
  };
  const checkCoupon = async (code: string, kind: "product" | "cart") => {
    try {
      const info = await api(
        "/coupons/" + encodeURIComponent(code.trim().toUpperCase()),
      );
      if (kind === "product") {
        setCouponInfo(info);
        setCouponApplied(true);
      } else {
        setCartCouponInfo(info);
        setCartCouponApplied(true);
      }
      return true;
    } catch (e) {
      setCatalogError((e as Error).message);
      if (kind === "product") setCouponApplied(false);
      else setCartCouponApplied(false);
      return false;
    }
  };

  useEffect(() => {
    const code =
      new URLSearchParams(location.search).get("coupon") ||
      sessionStorage.getItem("maysa_referral_coupon");
    if (!code) return;
    setCouponCode(code);
    setCartCoupon(code);
    void checkCoupon(code, "product");
    void checkCoupon(code, "cart");
    sessionStorage.setItem("maysa_referral_coupon", code);
    void send("/affiliate/visit", { coupon: code }).catch(() => {});
  }, [location.search]);

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const productKey =
      params.get("product") ||
      (location.pathname.startsWith("/products/")
        ? decodeURIComponent(location.pathname.slice(10))
        : null);
    if (!productKey) return;
    const normalized = productKey.toLowerCase();
    const matchedProduct = products.find(
      (product) =>
        product.sku.toLowerCase() === normalized ||
        product.id.toLowerCase() === normalized ||
        (product as any).slug === normalized,
    );
    if (matchedProduct) {
      setSelectedProduct(matchedProduct);
      setSelectedImage(matchedProduct.image);
      setSelectedQty(1);
      setStep("details");
    }
  }, [location.search, location.pathname, products]);

  // Reset subcategory and page when department changes
  React.useEffect(() => {
    setSelectedCategory("All");
    setCurrentPage(1);
  }, [selectedDept]);

  // Filter products by search query, category, and maximum price range
  const filteredProducts = useMemo(() => {
    let result = [...products];

    // Filter by Category
    if (selectedCategory !== "All") {
      result = result.filter((p) => p.category === selectedCategory);
    }

    // Filter by Search Query
    if (searchQuery.trim() !== "") {
      const query = searchQuery.toLowerCase().trim();
      result = result.filter(
        (p) =>
          p.name.toLowerCase().includes(query) ||
          p.faName.toLowerCase().includes(query) ||
          p.category.toLowerCase().includes(query) ||
          p.sku.toLowerCase().includes(query),
      );
    }

    // Filter by Price range max
    result = result.filter((p) => p.price <= priceRange);

    // Sorting Option
    if (sortOption === "low-to-high") {
      result.sort((a, b) => a.price - b.price);
    } else if (sortOption === "high-to-low") {
      result.sort((a, b) => b.price - a.price);
    } else if (sortOption === "featured") {
      result.sort(
        (a, b) => Number((b as any).featured) - Number((a as any).featured),
      );
    }

    return result;
  }, [
    products,
    selectedDept,
    selectedCategory,
    searchQuery,
    priceRange,
    sortOption,
  ]);

  // Reset pagination on filter change
  React.useEffect(() => {
    setCurrentPage(1);
  }, [selectedDept, selectedCategory, searchQuery, priceRange, sortOption]);

  // Pagination helper
  const totalPages = Math.ceil(filteredProducts.length / ITEMS_PER_PAGE) || 1;
  const paginatedProducts = useMemo(() => {
    const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
    return filteredProducts.slice(startIndex, startIndex + ITEMS_PER_PAGE);
  }, [filteredProducts, currentPage]);

  const handleBuy = (p: ExtendedProduct) => {
    setSelectedProduct(p);
    setSelectedImage(p.image);
    setSelectedQty(1);
    setStep("details");
  };

  const addToCart = async (product: ExtendedProduct, quantity = 1) => {
    const variant =
      product.variants?.find((v) => v.id === product.variantId) ||
      product.variants?.[0];
    if (!variant || variant.available < quantity) {
      setCatalogError("This variant does not have enough verified stock.");
      return;
    }
    const selected = {
      ...product,
      id: variant.id,
      variantId: variant.id,
      originalProductId: product.id,
      price: (variant.price_pence ?? Math.round(product.price * 100)) / 100,
    };
    const existing = cartItems.find((i) => i.product.id === variant.id);
    const next = existing
      ? cartItems.map((i) =>
          i.product.id === variant.id
            ? { ...i, quantity: Math.min(99, i.quantity + quantity) }
            : i,
        )
      : [...cartItems, { product: selected, quantity }];
    if (await persistCart(next)) {
      setCartNotice("Added " + product.name + " to your cart.");
      setCartOpen(true);
    }
  };
  const updateCartQuantity = async (productId: string, delta: number) => {
    await persistCart(
      cartItems
        .map((i) =>
          i.product.id === productId
            ? { ...i, quantity: Math.min(99, i.quantity + delta) }
            : i,
        )
        .filter((i) => i.quantity > 0),
    );
  };
  const removeCartItem = async (productId: string) => {
    await persistCart(cartItems.filter((i) => i.product.id !== productId));
  };

  const cartSubtotal = cartItems.reduce(
    (sum, item) => sum + item.product.price * item.quantity,
    0,
  );
  const cartDiscount =
    cartCouponApplied && cartCouponInfo
      ? cartItems.reduce(
          (sum, item) =>
            sum +
            (!cartCouponInfo.productId ||
            cartCouponInfo.productId ===
              (item.product.originalProductId || item.product.id)
              ? Math.round(
                  (item.product.price *
                    100 *
                    item.quantity *
                    cartCouponInfo.discountBps) /
                    10000,
                ) / 100
              : 0),
          0,
        )
      : 0;
  const cartTotal = Math.max(0, cartSubtotal - cartDiscount);
  const cartCount = cartItems.reduce((sum, item) => sum + item.quantity, 0);

  const checkoutCart = () => {
    if (!cartItems.length) return;
    saveCheckoutDraft({
      items: cartItems,
      couponCode: cartCoupon,
      couponApplied: cartCouponApplied,
      shippingMethod: "standard",
      createdAt: new Date().toISOString(),
    });
    if (!user) {
      signIn("/checkout");
      return;
    }
    setCartOpen(false);
    navigate("/checkout");
  };
  const checkoutSelectedProduct = () => {
    if (!selectedProduct) return;
    const variant =
      selectedProduct.variants?.find(
        (v) => v.id === selectedProduct.variantId,
      ) || selectedProduct.variants?.[0];
    if (!variant || variant.available < selectedQty) {
      setCatalogError("This variant is unavailable.");
      return;
    }
    saveCheckoutDraft({
      items: [
        {
          product: { ...selectedProduct, variantId: variant.id } as any,
          quantity: selectedQty,
        },
      ],
      couponCode,
      couponApplied,
      shippingMethod,
      createdAt: new Date().toISOString(),
    });
    if (!user) {
      signIn("/checkout");
      return;
    }
    navigate("/checkout");
  };

  const getPriceWithDiscount = (price: number) => {
    if (
      !couponApplied ||
      !couponInfo ||
      (couponInfo.productId && couponInfo.productId !== selectedProduct?.id)
    )
      return price;
    return (
      Math.round((price * 100 * (10000 - couponInfo.discountBps)) / 10000) / 100
    );
  };

  const categories = useMemo(
    () => [
      { en: "All", fa: "" },
      ...Array.from(
        new Set(products.map((p) => p.category).filter(Boolean)),
      ).map((en) => ({ en, fa: "" })),
    ],
    [products],
  );

  return (
    <div
      className="bg-[#0B0B0C] text-white min-h-screen relative overflow-x-hidden"
      id="shop-root"
    >
      {catalogError && (
        <p role="alert" className="relative z-20 bg-red-950/50 p-5 text-sm">
          {catalogError}
        </p>
      )}
      {loading && (
        <p role="status" className="p-10">
          Loading the collection...
        </p>
      )}
      {/* Background Radial Glow */}
      <div className="absolute top-10 left-1/3 w-[600px] h-[600px] bg-white/[0.02] rounded-full blur-[120px] pointer-events-none" />

      {/* Hero Banner header */}
      <div className="border-b border-white/5 py-12 bg-black/40 backdrop-blur-md relative z-10">
        <div className="mx-auto w-full max-w-[1580px] px-6 sm:px-8 lg:px-12 flex flex-col md:flex-row justify-between items-center gap-6">
          <div className="space-y-2 text-center md:text-left">
            <span className="text-[10px] tracking-[0.4em] font-medium text-white uppercase block">
              {isFarsi ? "" : "Official Maysa Products"}
            </span>
            <h1 className="text-3xl md:text-5xl font-medium tracking-tight uppercase font-serif">
              {isFarsi ? "" : "Maysa Luxury Archives"}
            </h1>
            <p className="text-xs text-muted max-w-xl mx-auto md:mx-0">
              {isFarsi
                ? ""
                : "Exclusive velvet cosmetic cases, vanity boxes, and satin scarves inspired by worldwide heritage motifs."}
            </p>
          </div>
        </div>
      </div>

      <div className="mx-auto w-full max-w-[1580px] px-6 sm:px-8 lg:px-12 py-12 relative z-10">
        <div className="flex flex-col lg:flex-row-reverse gap-12">
          {/* SIDEBAR SIDE CONTROLS */}
          <aside className="w-full lg:w-80 space-y-8 flex-shrink-0 lg:sticky lg:top-28 lg:self-start">
            <div className="p-8 bg-[#121214] border border-white/5 rounded-[40px] space-y-8 shadow-2xl">
              {/* Header inside sidebar */}
              <div className="border-b border-white/5 pb-5 space-y-1">
                <div className="flex items-center gap-2">
                  <SlidersHorizontal className="w-4 h-4 text-white" />
                  <span className="text-[10px] font-medium uppercase tracking-[0.3em] text-white">
                    {isFarsi ? "" : "Advanced Filters"}
                  </span>
                </div>
                <p className="text-[8.5px] text-muted font-normal tracking-widest uppercase">
                  {isFarsi ? "" : "Hand-Finished Textiles"}
                </p>
              </div>

              {/* Product search box */}
              <div className="space-y-2">
                <label className="text-[9px] uppercase tracking-[0.2em] font-medium text-muted block">
                  {isFarsi ? "" : "Search Title / Model SKU"}
                </label>
                <div className="relative">
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={isFarsi ? "" : "e.g., Paisley, Velvet..."}
                    className="w-full bg-black/60 border border-white/10 rounded-2xl pl-5 pr-12 py-3.5 text-[10.5px] font-normal tracking-wider focus:border-white outline-none text-white transition-colors"
                  />
                  <Search className="w-4 h-4 text-muted absolute right-4 top-4" />
                </div>
              </div>

              {/* Interactive Category list filter */}
              <div className="space-y-3">
                <label className="text-[9px] uppercase tracking-[0.2em] font-medium text-muted block">
                  {isFarsi ? "" : "Archive Collections"}
                </label>
                <div className="flex flex-col gap-2">
                  {categories.map((cat) => (
                    <button
                      key={cat.en}
                      onClick={() => setSelectedCategory(cat.en)}
                      className={`flex items-center justify-between py-2.5 px-4 rounded-xl text-[10.5px] font-normal tracking-tight transition-all duration-300 uppercase ${
                        selectedCategory === cat.en
                          ? "bg-white text-black font-medium scale-[1.02] shadow-xl"
                          : "text-muted hover:text-white hover:bg-white/5 border border-transparent hover:border-white/5"
                      }`}
                    >
                      <span>{isFarsi ? cat.fa : cat.en}</span>
                      <ArrowRight className="w-3.5 h-3.5 opacity-40 group-hover:opacity-100 transition-opacity" />
                    </button>
                  ))}
                </div>
              </div>

              {/* Price Range max limit slider */}
              <div className="space-y-4 pt-4 border-t border-white/5">
                <div className="flex justify-between text-[9px] uppercase tracking-[0.2em] font-medium text-muted">
                  <span>{isFarsi ? "" : "Max Price Limit"}</span>
                  <span className="text-white font-normal">£{priceRange}</span>
                </div>
                <input
                  type="range"
                  min="25"
                  max="250"
                  step="5"
                  value={priceRange}
                  onChange={(e) => setPriceRange(Number(e.target.value))}
                  className="w-full accent-white bg-white/10 h-1.5 rounded-lg cursor-pointer"
                />
                <div className="flex justify-between text-[8px] font-mono text-white/30 lowercase">
                  <span>£25 Range</span>
                  <span>£250 Limit</span>
                </div>
              </div>

              {/* Active Special Promo Code helper */}
              <button
                type="button"
                onClick={() => setShowSummerOffer(true)}
                className="w-full text-left bg-white/5 border border-white/10 p-5 rounded-2xl text-[10px] text-zinc-300 leading-relaxed font-normal uppercase tracking-wider space-y-1 hover:bg-white/10 transition-colors"
              >
                <div className="flex items-center gap-1.5 text-white">
                  <Gift className="w-4 h-4 text-white inline" />
                  <span>Summer Special Offer</span>
                </div>
                <p className="text-[9.5px] lowercase font-normal leading-normal text-muted">
                  Tap to view the waterproof beach cosmetic bag summer
                  promotion.
                </p>
                <div className="pt-2 text-center">
                  <span className="bg-white/10 text-white font-mono font-medium border border-white/10 py-1 px-3 rounded-full text-xs tracking-wider">
                    SUMMER30
                  </span>
                </div>
              </button>
            </div>
          </aside>

          {/* MAIN PRODUCT ARCHIVE GRID */}
          <main className="flex-grow min-w-0 lg:max-h-[calc(100vh-7rem)] lg:overflow-y-auto lg:pr-2">
            {/* Archive Toolbar, sorting controls */}
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-6 mb-12 pb-6 border-b border-white/5">
              <div className="space-y-1">
                <h2 className="text-2xl font-serif font-medium tracking-tight uppercase">
                  {isFarsi ? "" : "Bespoke Pouches"}
                </h2>
                <p className="text-[9px] uppercase tracking-[0.2em] text-muted font-normal">
                  {isFarsi ? "" : "HANDMADE TO ORDER AT UK DEPOTS"}
                </p>
              </div>

              <div className="flex items-center gap-4 flex-wrap w-full sm:w-auto">
                {/* Sorting choices drop down */}
                <select
                  value={sortOption}
                  onChange={(e) => setSortOption(e.target.value)}
                  className="bg-[#121214] border border-white/10 rounded-xl px-4 py-2.5 text-[10.5px] font-normal tracking-tight uppercase text-white min-w-[200px] focus:border-white/20 outline-none"
                >
                  <option value="relevance">
                    {isFarsi ? "" : "Sort by: Relevance"}
                  </option>
                  <option value="low-to-high">
                    {isFarsi ? "" : "Price: Low to High"}
                  </option>
                  <option value="high-to-low">
                    {isFarsi ? "" : "Price: High to Low"}
                  </option>
                  <option value="featured">
                    {isFarsi ? "" : "Sort by: Featured"}
                  </option>
                </select>

                <div className="bg-white/5 border border-white/10 px-4 py-2.5 rounded-xl text-[9px] font-medium tracking-widest uppercase">
                  {isFarsi
                    ? `${filteredProducts.length} Р В©РІР‚В¦Р РЃР вЂЎР В©РІР‚С› Р В«Р Р‰Р РЃР’В§Р В©Р С“Р РЃР вЂћ Р РЃРўвЂР РЃР вЂЎ`
                    : `${filteredProducts.length} Models`}
                </div>
              </div>
            </div>

            {/* Zero match block */}
            {filteredProducts.length === 0 ? (
              <div className="text-center py-32 space-y-6 bg-white/[0.01] border border-white/5 rounded-[40px] px-8 max-w-2xl mx-auto">
                <Compass className="w-14 h-14 text-white/20 mx-auto stroke-[1]" />
                <div className="space-y-2">
                  <h3 className="text-lg font-medium uppercase tracking-widest">
                    {isFarsi ? "" : "No heritage models match"}
                  </h3>
                  <p className="text-xs text-muted leading-relaxed">
                    {isFarsi
                      ? ""
                      : "Try broadening your price limits budget or select another collection category above."}
                  </p>
                </div>
                <button
                  onClick={() => {
                    setSelectedCategory("All");
                    setSearchQuery("");
                    setPriceRange(250);
                    setSortOption("relevance");
                  }}
                  className="bg-white text-black px-6 py-3 rounded-full text-[9px] font-medium uppercase tracking-widest hover:scale-105 transition-all"
                >
                  {isFarsi ? "" : "Clear All Filters"}
                </button>
              </div>
            ) : (
              <div className="space-y-16">
                {/* 3x3 Grid Layout representation of products */}
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-x-8 gap-y-12">
                  {paginatedProducts.map((product) => (
                    <div key={product.id} className="group relative space-y-4">
                      {/* Interactive Visual framing click triggers purchase modal */}
                      <div
                        onClick={() => handleBuy(product)}
                        className="aspect-square rounded-2xl bg-[#09090a] border border-white/10 overflow-hidden relative shadow-[0_18px_45px_rgba(0,0,0,0.32)] group-hover:border-white/30 cursor-zoom-in hover:shadow-[0_22px_55px_rgba(0,0,0,0.48)] transition-all duration-500"
                      >
                        <img
                          src={product.image}
                          alt={product.name}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover opacity-100 group-hover:scale-[1.16] transition-transform duration-700 ease-out"
                        />

                        {/* High fidelity labels, stock indicators overlay */}
                        <div className="absolute top-4 right-4 bg-black/80 backdrop-blur-md px-3.5 py-1.5 rounded-full border border-white/15 text-[8px] font-medium tracking-[0.2em] uppercase text-white">
                          {isFarsi
                            ? categories.find((c) => c.en === product.category)
                                ?.fa || product.category
                            : product.category}
                        </div>

                        {product.status === "Out of Stock" && (
                          <div className="absolute inset-0 bg-black/80 backdrop-blur-sm flex flex-col justify-center items-center text-center p-6 space-y-4">
                            <span className="text-[10px] font-medium tracking-[0.3em] uppercase bg-rose-500/10 text-rose-300 px-4 py-1.5 rounded-full border border-rose-500/30">
                              {isFarsi ? "" : "Fully Booked"}
                            </span>
                            <p className="text-[10px] text-muted max-w-[150px] uppercase font-normal leading-normal">
                              {isFarsi
                                ? ""
                                : "Request drops priority notification"}
                            </p>
                          </div>
                        )}

                        {/* Interactive trigger view overlay details button */}
                        {product.status !== "Out of Stock" && (
                          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/95 via-black/40 to-transparent p-6 flex flex-col gap-3 translate-y-6 opacity-0 group-hover:translate-y-0 group-hover:opacity-100 transition-all duration-300 z-20">
                            <div className="text-center">
                              <p className="text-[8.5px] font-medium uppercase text-white tracking-widest mb-1">
                                {isFarsi ? "" : "SECURE BUYOUT DETAILS"}
                              </p>
                            </div>
                            <button className="w-full bg-white text-black py-3 rounded-2xl text-[9.5px] font-medium uppercase tracking-[0.2em] hover:bg-slate-200 transition-colors">
                              {isFarsi ? "" : "Explore & Transact"}
                            </button>
                          </div>
                        )}
                      </div>

                      {/* Title, prices and Persian translations indicators */}
                      <div className="space-y-1.5 px-3">
                        <div className="flex justify-between items-start gap-4">
                          <div>
                            <p className="text-[8.5px] font-normal text-[#A2A2A5] tracking-widest uppercase">
                              Model SKU: {product.sku}
                            </p>
                            <h3 className="text-sm font-medium tracking-tight leading-snug text-white group-hover:text-white transition-colors uppercase">
                              {isFarsi ? product.faName : product.name}
                            </h3>
                          </div>

                          <div className="text-right">
                            <p className="text-sm font-serif font-medium tracking-tight text-white">
                              £{product.price}
                            </p>
                            <p className="text-[8.5px] text-white font-normal tracking-widest uppercase">
                              {product.status === "In Stock"
                                ? isFarsi
                                  ? ""
                                  : "In Stock"
                                : isFarsi
                                  ? ""
                                  : "Restocking"}
                            </p>
                          </div>
                        </div>

                        <p className="text-[10.5px] text-muted leading-relaxed line-clamp-2">
                          {isFarsi ? product.faDesc : product.desc}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>

                {/* HISTORICAL BOUTIQUE PAGE PAGINATION */}
                {totalPages > 1 && (
                  <div className="flex justify-center items-center gap-2 pt-10 border-t border-white/5">
                    {/* Previous page arrow selector */}
                    <button
                      onClick={() =>
                        setCurrentPage((prev) => Math.max(prev - 1, 1))
                      }
                      disabled={currentPage === 1}
                      className="w-12 h-12 rounded-xl bg-[#121214] border border-white/5 flex items-center justify-center hover:bg-white/5 hover:border-white/25 disabled:opacity-30 disabled:hover:bg-transparent transition-all"
                      aria-label="Previous Page"
                    >
                      <ChevronLeft className="w-5 h-5 text-white" />
                    </button>

                    {/* Array of exact available pages loop */}
                    {[...Array(totalPages)].map((_, index) => {
                      const pageNum = index + 1;
                      return (
                        <button
                          key={pageNum}
                          onClick={() => setCurrentPage(pageNum)}
                          className={`w-12 h-12 rounded-xl text-xs font-medium transition-all ${
                            currentPage === pageNum
                              ? "bg-white text-black font-medium shadow-xl scale-105"
                              : "bg-[#121214] border border-white/5 text-muted hover:text-white hover:bg-white/5"
                          }`}
                        >
                          {pageNum}
                        </button>
                      );
                    })}

                    {/* Next page arrow selector */}
                    <button
                      onClick={() =>
                        setCurrentPage((prev) => Math.min(prev + 1, totalPages))
                      }
                      disabled={currentPage === totalPages}
                      className="w-12 h-12 rounded-xl bg-[#121214] border border-white/5 flex items-center justify-center hover:bg-white/5 hover:border-white/25 disabled:opacity-30 disabled:hover:bg-transparent transition-all"
                      aria-label="Next Page"
                    >
                      <ChevronRight className="w-5 h-5 text-white" />
                    </button>
                  </div>
                )}
              </div>
            )}
          </main>
        </div>
      </div>

      <button
        type="button"
        onClick={() => setCartOpen(true)}
        className="fixed left-6 bottom-24 z-[120] w-16 h-16 rounded-full bg-white text-black shadow-2xl flex items-center justify-center hover:scale-105 transition-transform border border-black/10"
        aria-label="Open cart"
      >
        <ShoppingBag className="w-6 h-6" />
        {cartCount > 0 && (
          <span className="absolute -top-1 -left-1 min-w-6 h-6 px-1 rounded-full bg-rose-600 text-white text-[10px] font-medium flex items-center justify-center border border-black">
            {cartCount}
          </span>
        )}
      </button>

      <AnimatePresence>
        {cartOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[240] bg-black/50 backdrop-blur-sm"
            onClick={() => setCartOpen(false)}
          >
            <motion.aside
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ type: "spring", stiffness: 320, damping: 34 }}
              className="absolute right-0 top-0 h-full w-[min(28rem,92vw)] bg-[#111112] border-l border-white/10 shadow-2xl flex flex-col"
              onClick={(event) => event.stopPropagation()}
            >
              <div className="h-16 px-5 border-b border-white/10 flex items-center justify-between">
                <h3 className="text-sm font-medium tracking-tight text-white">
                  Review Your Cart ({cartCount})
                </h3>
                <button
                  type="button"
                  onClick={() => setCartOpen(false)}
                  className="text-zinc-400 hover:text-white"
                  aria-label="Close cart"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-5 space-y-5">
                {cartItems.length === 0 ? (
                  <div className="h-full min-h-[18rem] flex flex-col items-center justify-center text-center gap-4">
                    <ShoppingBag className="w-12 h-12 text-white/20" />
                    <p className="text-xs text-zinc-400 font-normal uppercase tracking-widest">
                      Your cart is empty
                    </p>
                  </div>
                ) : (
                  cartItems.map(({ product, quantity }) => (
                    <div
                      key={product.id}
                      className="grid grid-cols-[4.5rem_1fr_auto] gap-4 items-start"
                    >
                      <div className="relative">
                        <img
                          src={product.image}
                          alt={product.name}
                          referrerPolicy="no-referrer"
                          className="w-[4.5rem] h-[4.5rem] rounded-xl object-cover bg-black"
                        />
                        <button
                          type="button"
                          onClick={() => removeCartItem(product.id)}
                          className="absolute -top-2 -left-2 w-5 h-5 rounded-full bg-white text-black flex items-center justify-center"
                          aria-label="Remove item"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                      <div className="space-y-2">
                        <h4 className="text-xs font-medium leading-snug text-white">
                          {product.name || product.sku}
                        </h4>
                        <p className="text-[10px] text-zinc-500">
                          Color: Signature
                        </p>
                        <button
                          type="button"
                          className="text-[9px] text-zinc-500 hover:text-white"
                        >
                          Select options
                        </button>
                        <div className="inline-flex items-center border border-white/15 rounded-lg overflow-hidden">
                          <button
                            type="button"
                            onClick={() => updateCartQuantity(product.id, -1)}
                            className="w-8 h-7 flex items-center justify-center hover:bg-white/10"
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                          <span className="w-8 text-center text-[10px] font-medium">
                            {quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => updateCartQuantity(product.id, 1)}
                            className="w-8 h-7 flex items-center justify-center hover:bg-white/10"
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                      <p className="text-xs font-serif font-medium text-white whitespace-nowrap">
                        £{(product.price * quantity).toFixed(2)}
                      </p>
                    </div>
                  ))
                )}
              </div>

              <div className="border-t border-white/10 p-5 space-y-5 bg-[#0b0b0c]">
                <div className="space-y-2">
                  <label className="text-xs font-medium text-white flex items-center justify-between">
                    Got a discount code?
                    <ChevronRight className="w-4 h-4 rotate-90 text-zinc-500" />
                  </label>
                  <div className="flex border border-white/15 rounded-lg overflow-hidden bg-black">
                    <input
                      value={cartCoupon}
                      onChange={(event) => setCartCoupon(event.target.value)}
                      placeholder="MAYSA15"
                      className="flex-1 bg-transparent px-4 py-3 text-xs text-white outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => void checkCoupon(cartCoupon, "cart")}
                      className="bg-white text-black px-5 text-xs font-medium"
                    >
                      Apply
                    </button>
                  </div>
                </div>

                <div className="space-y-2 border-t border-white/10 pt-4">
                  <div className="flex items-center justify-between text-sm font-medium">
                    <span>Subtotal</span>
                    <span>£{cartTotal.toFixed(2)}</span>
                  </div>
                  {cartCouponApplied && (
                    <div className="flex items-center justify-between text-xs text-white font-normal">
                      <span>MAYSA15 discount</span>
                      <span>-£{cartDiscount.toFixed(2)}</span>
                    </div>
                  )}
                  <p className="text-[10px] text-zinc-500">
                    Shipping & taxes may be re-calculated at checkout
                  </p>
                </div>

                <button
                  type="button"
                  onClick={checkoutCart}
                  disabled={cartItems.length === 0}
                  className="w-full bg-white text-black rounded-lg py-4 text-sm font-medium flex items-center justify-center gap-2 disabled:opacity-40"
                >
                  <ShoppingBag className="w-4 h-4" />
                  Checkout&nbsp; £{cartTotal.toFixed(2)}
                </button>
                <button
                  type="button"
                  onClick={() => setCartOpen(false)}
                  className="w-full text-center text-xs font-normal text-white hover:text-zinc-200"
                >
                  Continue Shopping
                </button>
              </div>
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>

      {/* FULL RETAIL DETAIL AND PAYMENT ENVELOPE MODAL */}
      <AnimatePresence>
        {selectedProduct && step !== "view" && (
          <div className="fixed inset-0 z-[200] overflow-y-auto bg-black/85 px-4 py-6 text-white backdrop-blur-xl md:px-8">
            <motion.div
              initial={{ opacity: 0, y: 18, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 18, scale: 0.98 }}
              className="relative mx-auto my-4 w-full max-w-[1160px] rounded-[28px] border border-white/10 bg-black p-5 shadow-2xl md:p-7 lg:p-8"
            >
              {cartNotice && (
                <div className="mb-8 bg-white text-black px-5 py-4 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-[10px] font-normal">
                  <span>{cartNotice}</span>
                  <button
                    type="button"
                    onClick={() => setCartOpen(true)}
                    className="bg-black text-white px-5 py-2.5 rounded-xl uppercase tracking-widest font-medium"
                  >
                    View cart
                  </button>
                </div>
              )}

              {step === "details" && (
                <div className="mx-auto w-full">
                  <button
                    type="button"
                    onClick={() => {
                      setStep("view");
                      setSelectedProduct(null);
                      setSelectedImage("");
                      setCouponApplied(false);
                      setCouponCode("");
                    }}
                    className="mb-6 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-4 py-2.5 text-[10px] font-medium uppercase tracking-[0.2em] text-white transition-colors hover:bg-white/10"
                    aria-label="Back to products"
                  >
                    <ChevronLeft className="h-4 w-4" />
                    Back to products
                  </button>

                  <div className="grid w-full grid-cols-1 lg:grid-cols-12 gap-7 md:gap-8 items-start">
                    {/* Left column product highlight */}
                    <div className="lg:col-span-5 space-y-5 lg:sticky lg:top-8">
                      <div className="group mx-auto aspect-square w-full max-w-[500px] overflow-hidden relative bg-black border border-white/10 rounded-2xl cursor-zoom-in">
                        <img
                          src={selectedImage || selectedProduct.image}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.16]"
                          alt={selectedProduct.name}
                        />
                        <div className="absolute top-4 left-4 bg-black/60 backdrop-blur-md px-3.5 py-1 rounded-full border border-white/10 text-[8px] font-medium uppercase tracking-widest text-[#B5B5B8]">
                          Model: {selectedProduct.sku}
                        </div>
                      </div>

                      <div className="grid grid-cols-4 gap-3">
                        {getProductGallery(selectedProduct).map(
                          (image, index) => (
                            <button
                              key={`${image}-${index}`}
                              type="button"
                              onClick={() => setSelectedImage(image)}
                              className={`aspect-square overflow-hidden rounded-xl border bg-black transition-all ${
                                (selectedImage || selectedProduct.image) ===
                                image
                                  ? "border-white opacity-100"
                                  : "border-white/10 opacity-65 hover:border-white/30 hover:opacity-100"
                              }`}
                              aria-label={`View ${selectedProduct.name || selectedProduct.sku} image ${index + 1}`}
                            >
                              <img
                                src={image}
                                alt=""
                                className="h-full w-full object-cover"
                                referrerPolicy="no-referrer"
                              />
                            </button>
                          ),
                        )}
                      </div>

                      <div className="space-y-2">
                        <h4 className="text-[10px] font-medium uppercase tracking-[0.2em] text-[#919195] block">
                          {isFarsi ? "" : "Product Specifications"}
                        </h4>
                        <ul className="text-[11px] text-zinc-400 space-y-1.5 uppercase font-normal tracking-wider">
                          <li>
                            {isFarsi ? "" : "Dimensions: "}
                            <span className="text-white">
                              {isFarsi
                                ? selectedProduct.dimensionsFa
                                : selectedProduct.dimensionsEn}
                            </span>
                          </li>
                          <li>
                            {isFarsi ? "" : "Material: "}
                            <span className="text-white">
                              {isFarsi
                                ? selectedProduct.materialFa
                                : selectedProduct.materialEn}
                            </span>
                          </li>
                          <li className="flex items-center gap-1.5 text-white">
                            <ShieldCheck className="w-3.5 h-3.5 text-white" />
                            {isFarsi ? "" : "Includes custom luxury dust cover"}
                          </li>
                        </ul>
                      </div>
                    </div>

                    {/* Right column form checkout process */}
                    <div className="lg:col-span-7 space-y-6">
                      <div className="space-y-2">
                        <span className="text-[9px] uppercase tracking-[0.3em] font-medium text-[#9A9A9E] block bg-white/5 px-3 py-1 rounded-full w-fit border border-white/5">
                          {isFarsi ? "" : "Certified Safe Handshake Protocol"}
                        </span>
                        <h3 className="text-2xl md:text-3.5xl font-medium uppercase tracking-tight text-white font-serif leading-tight">
                          {isFarsi
                            ? selectedProduct.faName
                            : selectedProduct.name}
                        </h3>
                        <p className="text-xs text-muted leading-relaxed font-light">
                          {isFarsi
                            ? selectedProduct.faDesc
                            : selectedProduct.desc}
                        </p>
                      </div>

                      <div className="border-y border-white/10 py-5 space-y-4">
                        {selectedProduct.variants &&
                          selectedProduct.variants.length > 1 && (
                            <label className="block text-xs">
                              Variant
                              <select
                                className="mt-2 w-full rounded-xl bg-black border border-white/20 p-3"
                                value={
                                  selectedProduct.variantId ||
                                  selectedProduct.variants[0].id
                                }
                                onChange={(e) => {
                                  const variant =
                                    selectedProduct.variants!.find(
                                      (v) => v.id === e.target.value,
                                    );
                                  setSelectedProduct({
                                    ...selectedProduct,
                                    variantId: variant.id,
                                    price:
                                      (variant.price_pence ??
                                        (selectedProduct as any)
                                          .sale_price_pence ??
                                        (selectedProduct as any).price_pence) /
                                      100,
                                    status:
                                      variant.available > 0
                                        ? "In Stock"
                                        : "Out of Stock",
                                  });
                                  setSelectedQty(1);
                                }}
                              >
                                {selectedProduct.variants.map((v) => (
                                  <option key={v.id} value={v.id}>
                                    {v.name} {v.colour} {v.size} ?{" "}
                                    {v.available > 0
                                      ? "In stock"
                                      : "Unavailable"}
                                  </option>
                                ))}
                              </select>
                            </label>
                          )}
                        <div className="flex items-center justify-between gap-4">
                          <div>
                            <span className="block text-[9px] uppercase tracking-[0.25em] text-zinc-500 font-medium">
                              Price
                            </span>
                            <span className="text-2xl font-serif font-medium text-white">
                              £{selectedProduct.price}
                            </span>
                          </div>
                          <div className="flex items-center border border-white/15 rounded-xl overflow-hidden bg-black/40">
                            <button
                              type="button"
                              onClick={() =>
                                setSelectedQty((prev) => Math.max(1, prev - 1))
                              }
                              className="w-10 h-10 flex items-center justify-center hover:bg-white/10"
                              aria-label="Decrease quantity"
                            >
                              <Minus className="w-3.5 h-3.5" />
                            </button>
                            <span className="w-11 text-center text-xs font-medium">
                              {selectedQty}
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                setSelectedQty((prev) => Math.min(99, prev + 1))
                              }
                              className="w-10 h-10 flex items-center justify-center hover:bg-white/10"
                              aria-label="Increase quantity"
                            >
                              <Plus className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <button
                            type="button"
                            disabled={selectedProduct.status !== "In Stock"}
                            onClick={() =>
                              void addToCart(selectedProduct, selectedQty)
                            }
                            className="bg-white text-black py-3.5 rounded-2xl text-[10px] font-medium uppercase tracking-[0.2em] flex items-center justify-center gap-2 hover:bg-slate-200 transition-colors"
                          >
                            <ShoppingBag className="w-4 h-4" />
                            Add to cart
                          </button>
                          <button
                            type="button"
                            onClick={() => setCartOpen(true)}
                            className="border border-white/15 text-white py-3.5 rounded-2xl text-[10px] font-medium uppercase tracking-[0.2em] hover:bg-white/5 transition-colors"
                          >
                            Review cart
                          </button>
                        </div>
                      </div>

                      <ProductCommunity productId={selectedProduct.id} />
                      {/* Detail verification pricing */}
                      {(() => {
                        const unitPrice = selectedProduct.price;
                        const origPrice = unitPrice * selectedQty;
                        const basePrice =
                          getPriceWithDiscount(unitPrice) * selectedQty;
                        const shippingCost =
                          shippingMethod === "standard"
                            ? basePrice >= 50
                              ? 0
                              : 3.99
                            : shippingMethod === "express"
                              ? 5.99
                              : 9.99;
                        const grandTotal = basePrice + shippingCost;
                        const vatPortion = parseFloat(
                          ((basePrice / 1.2) * 0.2).toFixed(2),
                        );

                        return (
                          <div className="space-y-6">
                            {/* UK SHIPPING METHOD SELECTOR */}
                            <div
                              className="space-y-3 p-5 bg-white/[0.02] border border-white/5 rounded-3xl"
                              id="uk-shipping-selector-wrapper"
                            >
                              <label className="text-[9.5px] tracking-[0.18em] text-[#9A9A9E] font-normal block">
                                {isFarsi
                                  ? ""
                                  : "Select UK Shipping Service (Royal Mail)"}
                              </label>

                              <details className="group rounded-2xl border border-white/10 bg-black/30 p-3">
                                <summary className="cursor-pointer list-none px-2 py-2 text-xs font-normal text-white flex items-center justify-between">
                                  <span>View Royal Mail delivery items</span>
                                  <span className="text-zinc-500 group-open:rotate-90 transition-transform">
                                    вЂє
                                  </span>
                                </summary>
                                <div className="grid grid-cols-1 gap-2.5 pt-3">
                                  {/* Standard RM 48 */}
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setShippingMethod("standard")
                                    }
                                    className={`p-4 rounded-2xl border text-left flex justify-between items-center transition-all ${
                                      shippingMethod === "standard"
                                        ? "bg-white/10 border-white text-white"
                                        : "bg-[#0B0B0C] border-white/5 text-zinc-400 hover:border-white/20"
                                    }`}
                                  >
                                    <div>
                                      <span className="text-[11px] font-medium block text-white uppercase tracking-wider">
                                        {isFarsi
                                          ? ""
                                          : "UK Standard Tracked (Royal Mail 48)"}
                                      </span>
                                      <span className="text-[9.5px] text-zinc-500 block leading-tight">
                                        {isFarsi ? "" : ""}
                                      </span>
                                    </div>
                                    <span className="text-xs font-medium font-serif text-white">
                                      {basePrice >= 50
                                        ? isFarsi
                                          ? ""
                                          : "FREE"
                                        : ""}
                                    </span>
                                  </button>

                                  {/* Express RM 24 */}
                                  <button
                                    type="button"
                                    onClick={() => setShippingMethod("express")}
                                    className={`p-4 rounded-2xl border text-left flex justify-between items-center transition-all ${
                                      shippingMethod === "express"
                                        ? "bg-white/10 border-white text-white"
                                        : "bg-[#0B0B0C] border-white/5 text-zinc-400 hover:border-white/20"
                                    }`}
                                  >
                                    <div>
                                      <span className="text-[11px] font-medium block text-white uppercase tracking-wider">
                                        {isFarsi
                                          ? ""
                                          : "UK Express Next-Day Spec (Royal Mail Tracked 24)"}
                                      </span>
                                      <span className="text-[9.5px] text-zinc-500 block leading-tight">
                                        {isFarsi
                                          ? ""
                                          : "1-2 business days with fast queue prioritize packaging"}
                                      </span>
                                    </div>
                                    <span className="text-xs font-medium font-serif text-white">
                                      £5.99
                                    </span>
                                  </button>

                                  {/* Next-Day Special Courier */}
                                  <button
                                    type="button"
                                    onClick={() => setShippingMethod("nextday")}
                                    className={`p-4 rounded-2xl border text-left flex justify-between items-center transition-all ${
                                      shippingMethod === "nextday"
                                        ? "bg-white/10 border-white text-white"
                                        : "bg-[#0B0B0C] border-white/5 text-zinc-400 hover:border-white/20"
                                    }`}
                                  >
                                    <div>
                                      <span className="text-[11px] font-medium block text-white uppercase tracking-wider">
                                        {isFarsi
                                          ? ""
                                          : "Guaranteed Next-Day Air (Premium Courier)"}
                                      </span>
                                      <span className="text-[9.5px] text-zinc-500 block leading-tight">
                                        {isFarsi
                                          ? ""
                                          : "Before 1:00 PM next business day delivery guaranteed"}
                                      </span>
                                    </div>
                                    <span className="text-xs font-medium font-serif text-white">
                                      £9.99
                                    </span>
                                  </button>
                                </div>
                              </details>
                            </div>

                            {/* BILLING MATRIX */}
                            <div className="bg-black/40 border border-white/5 p-6 rounded-3xl space-y-4">
                              <div className="flex justify-between items-center text-xs">
                                <span className="text-muted font-normal uppercase">
                                  {isFarsi ? "" : "Subtotal Value:"}
                                </span>
                                <span
                                  className={`${couponApplied ? "line-through opacity-50" : "text-white"}`}
                                >
                                  £{origPrice}
                                </span>
                              </div>

                              {couponApplied && (
                                <div className="flex justify-between items-center text-xs text-white">
                                  <span className="font-normal uppercase">
                                    {isFarsi
                                      ? ""
                                      : "Products discount applied (15%):"}
                                  </span>
                                  <span>-£{Math.round(origPrice * 0.15)}</span>
                                </div>
                              )}

                              <div className="flex justify-between items-center text-xs text-zinc-400">
                                <span className="font-normal uppercase">
                                  {isFarsi
                                    ? ""
                                    : "UK Domestic Postal Carriage:"}
                                </span>
                                <span className="font-serif">
                                  £{shippingCost.toFixed(2)}
                                </span>
                              </div>

                              <div className="flex justify-between items-center text-xs text-zinc-400 border-t border-white/5 pt-3">
                                <div className="flex flex-col">
                                  <span className="font-normal uppercase">
                                    {isFarsi ? "" : "Included UK VAT (20%):"}
                                  </span>
                                  <span className="text-[9px] text-[#A3A3A8] normal-case">
                                    {isFarsi
                                      ? `Р В©РІР‚В¦Р РЃР’В­Р РЃР’В§Р РЃРЎвЂ“Р РЃР РѓР В©РІР‚РЋ Р РЃРЎвЂ“Р В©РІР‚РЋР В©РІР‚В¦ Р В©РІР‚В¦Р РЃР’В§Р В©РІР‚С›Р В«Р Р‰Р РЃР’В§Р РЃР вЂћР В«Р Р‰: £${vatPortion}`
                                      : `Tax Portion on sales: £${vatPortion}`}
                                  </span>
                                </div>
                                <span className="font-serif">
                                  £{vatPortion.toFixed(2)}
                                </span>
                              </div>

                              <div className="flex justify-between items-center border-t border-white/10 pt-4">
                                <span className="text-sm font-medium uppercase text-white">
                                  {isFarsi ? "" : "Grand Invoice Total:"}
                                </span>
                                <span className="text-xl md:text-2.5xl font-serif font-medium text-white">
                                  £{grandTotal.toFixed(2)}
                                </span>
                              </div>
                            </div>
                          </div>
                        );
                      })()}

                      {/* Promo Coupons box input */}
                      <div className="space-y-2">
                        <label className="text-[9.5px] uppercase tracking-[0.2em] text-muted font-medium block">
                          {isFarsi ? "" : "Promo / Diplomatic Voucher Code"}
                        </label>
                        <div className="flex gap-2">
                          <input
                            type="text"
                            value={couponCode}
                            onChange={(e) => (
                              setCouponCode(e.target.value),
                              setCouponApplied(false)
                            )}
                            placeholder="e.g., MAYSA15"
                            className="flex-grow bg-[#0B0B0C] border border-white/10 rounded-2xl px-5 py-3.5 text-[10px] font-medium tracking-widest uppercase focus:border-white outline-none text-white transition-colors"
                          />
                          <button
                            onClick={() => {
                              void checkCoupon(couponCode, "product");
                            }}
                            className="bg-white text-black px-6 py-3.5 rounded-2xl font-medium text-[10px] tracking-widest uppercase hover:bg-slate-200 transition-colors"
                          >
                            {isFarsi ? "" : "Apply"}
                          </button>
                        </div>
                      </div>

                      {/* Open dedicated checkout page */}
                      <div className="space-y-4">
                        <button
                          onClick={checkoutSelectedProduct}
                          className="w-full bg-white text-black py-4.5 rounded-3xl font-medium uppercase tracking-[0.3em] text-[10px] hover:scale-[1.02] active:scale-[0.98] transition-all disabled:opacity-50 shadow-2xl flex items-center justify-center gap-3"
                        >
                          <ShoppingBag className="w-4 h-4 text-black stroke-[2.5]" />
                          <span>
                            {isFarsi ? "" : "CONTINUE TO SECURE CHECKOUT"}
                          </span>
                        </button>

                        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 text-[9px] uppercase tracking-widest text-[#8A8A8D] font-normal">
                          <div className="flex items-center gap-1.5">
                            <ShieldCheck className="w-4 h-4 text-white" />
                            <span>TLS 1.3 Certified Encrypted</span>
                          </div>
                          <div>
                            {isFarsi
                              ? ""
                              : "secured priority dispatch with tracking"}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showSummerOffer && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[140] bg-black/80 backdrop-blur-xl flex items-center justify-center p-6"
            onClick={() => setShowSummerOffer(false)}
          >
            <motion.div
              initial={{ scale: 0.95, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.95, y: 20 }}
              className="w-full max-w-md bg-[#101012] border border-white/20 rounded-[32px] p-8 text-center space-y-6 shadow-2xl"
              onClick={(event) => event.stopPropagation()}
            >
              <button
                type="button"
                onClick={() => setShowSummerOffer(false)}
                className="absolute right-6 top-6 text-slate-400 hover:text-white"
                aria-label="Close summer offer"
              >
                <X className="w-5 h-5" />
              </button>
              <Gift className="w-10 h-10 text-white mx-auto" />
              <div className="space-y-3">
                <span className="text-[10px] font-medium uppercase tracking-[0.35em] text-white">
                  Summer Special
                </span>
                <h3 className="text-2xl font-medium uppercase font-serif text-white">
                  Waterproof Beach Cosmetic Bags
                </h3>
                <p className="text-sm text-slate-300 leading-relaxed">
                  Summer waterproof beach makeup bags with 30% discount. Use
                  code <strong className="text-zinc-200">SUMMER30</strong> at
                  checkout.
                </p>
              </div>
              <Link
                to="/summer-offer"
                onClick={() => setShowSummerOffer(false)}
                className="block w-full bg-white text-black rounded-full py-4 text-[10px] font-medium uppercase tracking-widest"
              >
                View Summer Page
              </Link>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* SECURED TRUST FOOTER STRIP */}
      <div className="border-t border-white/5 py-12 bg-black z-10 relative">
        <div className="container mx-auto px-6 max-w-4xl text-center space-y-6">
          <p className="text-[10px] tracking-[0.12em] font-normal text-muted">
            Secured payment protocol by Maysa Cosmetic
          </p>
          <div className="flex justify-center items-center gap-4 opacity-75">
            <img
              src="./paypal-button.png"
              alt="PayPal Guarantee"
              className="h-16 md:h-20 w-auto object-contain"
            />
          </div>
          <p className="text-[10px] text-muted max-w-md mx-auto leading-relaxed font-normal">
            Certified PCI-Compliant checkout processing. All shipments trace
            directly to our official depot with international courier
            protection.
          </p>
        </div>
      </div>
    </div>
  );
};

export default Shop;
