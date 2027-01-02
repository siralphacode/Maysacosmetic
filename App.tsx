import "./components/workspace.css";
import StorefrontSurface from "./components/StorefrontSurface";
import React, { useState, useEffect, lazy, Suspense } from "react";
import {
  BrowserRouter as Router,
  Routes,
  Route,
  Link,
  useLocation,
  useNavigate,
} from "react-router-dom";
import {
  ShoppingBag,
  User,
  Zap,
  Menu,
  X,
  MessageCircle,
  Send,
  Compass,
  FileText,
  ArrowUp,
  Gift,
  Instagram,
  Linkedin,
  Search,
  Youtube,
  Twitter,
  Moon,
  SunMedium,
  PackageCheck,
  Users,
  Mail,
  ArrowRight,
} from "lucide-react";
import Landing from "./pages/Landing";
import Shop from "./pages/Shop";
import Checkout from "./pages/Checkout";
import AffiliatePortal from "./pages/AffiliatePortal";
import UserPortal from "./pages/UserPortal";
const AdminDashboard = lazy(() => import("./pages/AdminDashboard"));
import { surface } from "./lib/api";
import { refreshCustomer } from "./lib/maysaStore";
import {
  ManagedPage,
  SiteProvider,
  BrandLogo,
} from "./components/ManagedContent";
import PwaInstall from "./components/PwaInstall";
import HostnameRoutes from "./components/HostnameRoutes";
import BrandIdentity from "./components/BrandIdentity";
import About from "./pages/About";
import News from "./pages/News";
import Policies from "./pages/Policies";
import SeoGuide from "./pages/SeoGuide";
import SummerOffer from "./pages/SummerOffer";
import {
  getCurrentUser,
  getOrdersForUser,
  logoutCurrentUser,
  setCurrentUser,
} from "./lib/maysaStore";
import {
  addLiveChatMessage,
  getLiveChatMessagesForUser,
  getUnreadUserChatCount,
  liveChatEventName,
  markUserChatRead,
  syncLiveChatFromServer,
} from "./lib/liveChatStore";

// Shared State for the demo
export const AuthContext = React.createContext<{
  user: any;
  login: (customDetails?: any) => void;
  logout: () => void;
  messages: any[];
  addMessage: (text: string, sender?: "user" | "admin") => void;
}>({
  user: null,
  login: () => {},
  logout: () => {},
  messages: [],
  addMessage: (text: string, sender?: "user" | "admin") => {},
});

const playNotificationSound = () => {
  try {
    const AudioContextClass =
      window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioContextClass) return;
    const context = new AudioContextClass();
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = "sine";
    oscillator.frequency.value = 880;
    gain.gain.setValueAtTime(0.0001, context.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.08, context.currentTime + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, context.currentTime + 0.24);
    oscillator.connect(gain);
    gain.connect(context.destination);
    oscillator.start();
    oscillator.stop(context.currentTime + 0.26);
  } catch {}
};

const SupportChat: React.FC<{
  user: any;
  messages: any[];
  unreadCount: number;
  onSendMessage: (text: string, sender?: "user" | "admin") => void;
  onOpen: () => void;
}> = ({ user, messages, unreadCount, onSendMessage, onOpen }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [text, setText] = useState("");
  const [activeChatTab, setActiveChatTab] = useState<"team" | "questions">(
    "team",
  );
  const [showMoreQuestions, setShowMoreQuestions] = useState(0);
  const [hasScrolled, setHasScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setHasScrolled(window.scrollY > 180);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const guideQuestions = [
    "Which Maysa makeup bag is best for daily essentials?",
    "Are the summer beach cosmetic bags water-resistant?",
    "How does the 30% summer offer work?",
    "How is UK VAT calculated at checkout?",
    "Do you deliver to every UK region?",
    "What materials are used inside velvet vanity cases?",
    "How do I track my order after payment?",
    "Can I choose online or offline payment?",
    "How should I care for a velvet cosmetic pouch?",
    "Which bag has an integrated mirror?",
    "When does admin approval move my order to preparation?",
    "What is different about Maysa zipper and lining quality?",
    "Which cosmetic bag is best for beach and summer travel?",
    "What is the difference between velvet bags and vanity cases?",
    "Which Maysa bag is best for brushes and palettes?",
    "Do the bags include protective inner compartments?",
    "Can I order a cosmetic bag as a gift?",
    "Which products come with premium packaging?",
    "What size bag should I choose for daily handbag use?",
    "What size bag should I choose for travel?",
    "Are the mirror cosmetic bags suitable for touch-ups?",
    "How strong are the zippers for daily use?",
    "What lining materials are used to protect makeup items?",
    "Are the beach cosmetic bags easy to clean?",
    "How long does UK delivery usually take?",
    "Is shipping available across England, Scotland, Wales, and Northern Ireland?",
    "What happens after I fill the order form?",
    "What happens after online payment is confirmed?",
    "How does offline payment confirmation work?",
    "When will I receive my order tracking code?",
    "Can I check the order preparation stage in my profile?",
    "How are approved orders synced with management?",
    "Can I change my delivery address after ordering?",
    "What details do I need for checkout?",
    "Are prices shown with UK VAT included?",
    "Can I compare different cosmetic bag collections?",
    "Which collection is best for luxury gifting?",
    "What makes Maysa Cosmetic bags different from ordinary pouches?",
    "How do I keep velvet material in good condition?",
  ];

  const guideAnswers: Record<string, string> = {
    "Which Maysa makeup bag is best for daily essentials?":
      "For daily essentials, choose a compact velvet pouch or mirror case. They are light, structured, and suitable for powder, lipstick, brushes, perfume and small beauty tools.",
    "Are the summer beach cosmetic bags water-resistant?":
      "The summer beach cosmetic bags are designed with easier-care, travel-friendly materials. They help protect beauty essentials from light splashes and beach use, but they should not be submerged in water.",
    "How does the 30% summer offer work?":
      "The summer offer applies to selected waterproof beach cosmetic bags. Add the item to cart and use the active summer voucher when available; the discount is calculated before checkout.",
    "How is UK VAT calculated at checkout?":
      "Prices include UK VAT where applicable. At checkout, the order summary shows the included VAT portion separately so the total remains clear.",
    "Do you deliver to every UK region?":
      "Yes, the checkout supports United Kingdom delivery coverage across England, Scotland, Wales and Northern Ireland with city, region and postcode fields.",
    "What materials are used inside velvet vanity cases?":
      "Maysa vanity cases use structured textile frames, velvet or premium outer fabric, satin or brocade-style lining, reinforced corners and durable zipper hardware depending on the model.",
    "How do I track my order after payment?":
      "After payment or bank-transfer submission, your order appears in your profile dashboard with order status, payment status and tracking code when processing starts.",
    "Can I choose online or offline payment?":
      "Yes. Checkout supports PayPal online gateway and offline bank transfer. Online payments are verified first; bank transfers wait for admin approval.",
    "How should I care for a velvet cosmetic pouch?":
      "Keep velvet away from heavy moisture, perfume spills and sharp tools. Use a soft dry cloth for surface dust and store it without crushing the shape.",
    "Which bag has an integrated mirror?":
      "Look for products in the Mirror cases collection. Those models include mirror-focused structure for travel, touch-ups and compact vanity use.",
    "When does admin approval move my order to preparation?":
      "For offline transfer orders, admin reviews the reference first. Once approved, the order status moves to preparation and then dispatch tracking.",
    "What is different about Maysa zipper and lining quality?":
      "Maysa focuses on smooth zipper movement, reinforced zipper ends, stronger seam areas and finished linings that protect makeup items instead of feeling like plain storage.",
    "Which cosmetic bag is best for beach and summer travel?":
      "For summer travel, choose water-resistant or easy-clean designer pouches with enough room for sunscreen, lip items, compact makeup and small travel bottles.",
    "What is the difference between velvet bags and vanity cases?":
      "Velvet bags are softer, compact and elegant for daily use. Vanity cases are larger, more structured and better for full routines, palettes, bottles and organized travel.",
    "Which Maysa bag is best for brushes and palettes?":
      "A structured vanity case is best for brushes and palettes because it gives more room, shape support and better separation for larger items.",
    "Do the bags include protective inner compartments?":
      "Several vanity cases and selected pouches include protective lining, inner sections or structured space. Check the product details for each model.",
    "Can I order a cosmetic bag as a gift?":
      "Yes. Maysa bags are suitable for gifting, especially velvet pouches, signature cosmetic bags and premium vanity cases.",
    "Which products come with premium packaging?":
      "Premium and signature products are prepared with brand-focused presentation. Product pages and order processing confirm the packaging level for each order.",
    "What size bag should I choose for daily handbag use?":
      "For handbag use, choose a compact pouch around daily essentials size. It should hold lipstick, powder, mascara, small brush and fragrance without taking too much space.",
    "What size bag should I choose for travel?":
      "For travel, choose a vanity case or larger structured makeup bag with room for palettes, bottles, brushes and accessories.",
    "Are the mirror cosmetic bags suitable for touch-ups?":
      "Yes. Mirror cosmetic bags are designed for touch-ups, events, travel and compact vanity moments when you need quick access.",
    "How strong are the zippers for daily use?":
      "Maysa products are selected around durable zipper movement and reinforced high-stress areas, especially zipper ends and folded edges.",
    "What lining materials are used to protect makeup items?":
      "Depending on the model, linings include satin, brocade-style textile, woven lining or structured protective inner fabric.",
    "Are the beach cosmetic bags easy to clean?":
      "Beach-focused cosmetic bags are easier to wipe than velvet pieces. Use a soft damp cloth lightly and dry fully before storage.",
    "How long does UK delivery usually take?":
      "Standard UK tracked delivery is normally several business days. Express and next-day courier options may be available during checkout.",
    "Is shipping available across England, Scotland, Wales, and Northern Ireland?":
      "Yes, UK checkout coverage includes England, Scotland, Wales and Northern Ireland with Royal Mail or courier service options.",
    "What happens after I fill the order form?":
      "After the checkout form is completed, you choose PayPal or bank transfer. The order is then saved to your profile and admin panel.",
    "What happens after online payment is confirmed?":
      "After PayPal confirms and verifies the payment, the system records the order, transaction history, invoice email and admin order status.",
    "How does offline payment confirmation work?":
      "For bank transfer, enter your transfer reference. Admin checks it in the panel, approves it, and the order moves into preparation.",
    "When will I receive my order tracking code?":
      "The tracking code appears when the order is approved and moved into the preparation or dispatch process.",
    "Can I check the order preparation stage in my profile?":
      "Yes. Your profile dashboard shows order history, payment status, preparation status and delivery progress.",
    "How are approved orders synced with management?":
      "Approved orders are recorded in the admin dashboard with customer details, address, payment method and order history.",
    "Can I change my delivery address after ordering?":
      "If the order has not been dispatched, contact support quickly through live chat so admin can review the address change.",
    "What details do I need for checkout?":
      "You need recipient name, UK phone number, address line, city, county or region, postcode and payment method.",
    "Are prices shown with UK VAT included?":
      "Yes, product and checkout prices are shown in pounds. Checkout also displays the included VAT portion.",
    "Can I compare different cosmetic bag collections?":
      "Yes. Use the shop filters to compare Velvet Bags, Vanity Cases, Mirror cases, Scarf Plus and Designer Pouches.",
    "Which collection is best for luxury gifting?":
      "Velvet Bags and premium Vanity Cases are the best choices for luxury gifting because they feel more structured, refined and presentation-ready.",
    "What makes Maysa Cosmetic bags different from ordinary pouches?":
      "Maysa focuses on luxury textile feel, structured shape, refined lining, stronger details and a design language made for premium cosmetic storage.",
    "How do I keep velvet material in good condition?":
      "Store velvet in a dry place, avoid heavy pressure, keep it away from sharp tools and clean gently with a soft dry cloth.",
  };

  const visibleQuestions = guideQuestions.slice(0, 4 + showMoreQuestions * 4);
  const handleQuestion = (question: string) => {
    onSendMessage(question);
    window.setTimeout(() => {
      onSendMessage(
        guideAnswers[question] ||
          "A Maysa concierge answer will be added shortly.",
        "admin",
      );
    }, 350);
    setText("");
  };

  const submitText = () => {
    if (!text.trim()) return;
    onSendMessage(text);
    setText("");
  };

  return (
    <div className="fixed bottom-8 right-8 z-[100]">
      {isOpen ? (
        <div className="w-[min(22rem,calc(100vw-2rem))] h-[32rem] bg-surface border border-white/10 rounded-[32px] shadow-2xl flex flex-col overflow-hidden animate-in slide-in-from-bottom-4">
          <div className="bg-white text-black p-4 flex justify-between items-center">
            <span className="text-[10px] font-medium uppercase tracking-widest">
              Maysa Live Concierge
            </span>
            <button onClick={() => setIsOpen(false)}>
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="grid grid-cols-2 border-b border-white/10 bg-black p-2">
            <button
              type="button"
              onClick={() => setActiveChatTab("team")}
              className={`rounded-full px-3 py-2 text-[10px] font-medium transition-colors ${
                activeChatTab === "team"
                  ? "bg-white text-black"
                  : "text-zinc-400 hover:text-white"
              }`}
            >
              تیم مایسا کاسماتیک
            </button>
            <button
              type="button"
              onClick={() => setActiveChatTab("questions")}
              className={`rounded-full px-3 py-2 text-[10px] font-medium transition-colors ${
                activeChatTab === "questions"
                  ? "bg-white text-black"
                  : "text-zinc-400 hover:text-white"
              }`}
            >
              Quick Questions
            </button>
          </div>
          <div className="flex-grow p-4 overflow-y-auto space-y-4">
            {activeChatTab === "questions" ? (
              <div className="space-y-2">
                <p className="text-[9px] text-muted uppercase tracking-widest font-medium">
                  Quick Questions
                </p>
                <div className="grid grid-cols-1 gap-2">
                  {visibleQuestions.map((question) => (
                    <button
                      key={question}
                      type="button"
                      onClick={() => handleQuestion(question)}
                      className="text-left bg-white/5 hover:bg-white/10 border border-white/10 rounded-2xl px-3 py-2 text-[10px] text-slate-200 font-normal leading-snug transition-colors"
                    >
                      {question}
                    </button>
                  ))}
                </div>
                {visibleQuestions.length < guideQuestions.length && (
                  <button
                    type="button"
                    onClick={() => setShowMoreQuestions((prev) => prev + 1)}
                    className="w-full border border-white/20 bg-white/10 text-zinc-200 rounded-full py-2 text-[9px] font-medium uppercase tracking-widest"
                  >
                    Show More Questions
                  </button>
                )}
              </div>
            ) : (
              <>
                <div className="rounded-2xl border border-white/10 bg-white/5 p-3">
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-[11px] font-medium text-white">
                      تیم مایسا کاسماتیک
                    </span>
                    <span className="rounded-full bg-emerald-500/15 px-2.5 py-1 text-[8px] font-medium text-emerald-300">
                      Online
                    </span>
                  </div>
                  <p className="mt-2 text-[10px] leading-relaxed text-zinc-400">
                    برای پیگیری سفارش، آدرس، پرداخت یا کد رهگیری پیام بفرستید.
                    پیام شما در پنل مدیریت آنلاین دیده می‌شود.
                  </p>
                </div>
                {!user && (
                  <p className="text-[10px] text-muted text-center mt-10 uppercase font-normal">
                    Login to start live support.
                  </p>
                )}
                {user && messages.length === 0 && (
                  <p className="text-[10px] text-muted text-center mt-10 uppercase font-normal">
                    Send a message to the management panel.
                  </p>
                )}
                {messages.map((m, i) => (
                  <div
                    key={i}
                    className={`flex ${m.sender === "user" ? "justify-end" : "justify-start"}`}
                  >
                    <div
                      className={`max-w-[80%] p-3 rounded-2xl text-[10px] font-normal ${m.sender === "user" ? "bg-white text-black" : "bg-white/5 text-white border border-white/10"}`}
                    >
                      {m.sender === "admin" && (
                        <span className="mb-1 block text-[8px] font-medium text-zinc-400">
                          تیم مایسا کاسماتیک
                        </span>
                      )}
                      {m.text}
                    </div>
                  </div>
                ))}
              </>
            )}
          </div>
          <div className="p-4 border-t border-white/5 flex gap-2">
            <input
              value={text}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && submitText()}
              placeholder={
                user ? "Message تیم مایسا کاسماتیک..." : "Login required"
              }
              disabled={!user}
              className="flex-grow bg-white/5 border border-white/10 rounded-full px-4 py-2 text-[10px] focus:outline-none focus:border-white/40"
            />
            <button
              onClick={submitText}
              disabled={!user}
              className="w-10 h-10 bg-white text-black rounded-full flex items-center justify-center hover:scale-105 transition-all"
            >
              <Send className="w-4 h-4" />
            </button>
          </div>
        </div>
      ) : (
        <button
          onClick={() => {
            if (hasScrolled) {
              window.scrollTo({ top: 0, behavior: "smooth" });
            } else {
              setIsOpen(true);
              onOpen();
            }
          }}
          className="w-16 h-16 bg-white text-black rounded-full shadow-2xl flex items-center justify-center hover:scale-110 transition-all group relative"
          aria-label={hasScrolled ? "Back to top" : "Open Maysa concierge"}
        >
          {unreadCount > 0 && !hasScrolled && (
            <span className="absolute -top-1 -right-1 min-w-6 h-6 rounded-full bg-red-500 text-white text-[10px] flex items-center justify-center border border-black">
              {unreadCount}
            </span>
          )}
          {hasScrolled ? (
            <ArrowUp className="w-6 h-6" />
          ) : (
            <MessageCircle className="w-6 h-6 group-hover:rotate-12 transition-transform" />
          )}
        </button>
      )}
    </div>
  );
};

const Header: React.FC<{
  user: any;
  theme: "dark" | "light";
  onThemeToggle: () => void;
}> = ({ user, theme, onThemeToggle }) => {
  const [isOpen, setIsOpen] = useState(false);
  const location = useLocation();
  const isFarsi = false;

  if (location.pathname === "/") {
    return null;
  }

  const navItems = [
    { label: "Home", path: "/", icon: Compass },
    { label: "Products", path: "/shop", icon: ShoppingBag },
    { label: "About Us", path: "/about", icon: Compass },
    {
      label: "Manufacturing",
      path: "/about#manufacturing",
      icon: PackageCheck,
    },
    { label: "Business Partnership", path: "/about#partnership", icon: Users },
    { label: "Blog", path: "/news", icon: FileText },
    { label: "Contact", path: "/about#contact", icon: Mail },
  ];

  const isActive = (path: string) => {
    const pathname = path.split("#")[0];
    return location.pathname === pathname && !path.includes("#");
  };

  return (
    <nav className="sticky top-0 z-50 bg-black border-b border-white/5">
      {user && (
        <Link
          to="/summer-offer"
          className="w-full bg-white text-black px-4 py-2 text-[10px] font-medium uppercase tracking-[0.22em] flex items-center justify-center gap-2 hover:bg-zinc-200 transition-colors"
        >
          <Gift className="w-3.5 h-3.5" />
          Summer Special Offer
        </Link>
      )}

      <div className="container mx-auto flex justify-between items-center bg-black py-4 px-6">
        <Link
          to="/"
          className="flex items-center gap-2 animate-in fade-in active:scale-95 transition-transform"
        >
          <BrandIdentity />
        </Link>

        <div className="hidden xl:flex items-center gap-5">
          {navItems.map((item) => (
            <Link
              key={item.path}
              to={item.path}
              className={`whitespace-nowrap text-[10px] font-medium transition-all duration-300 ${
                isActive(item.path)
                  ? "text-white underline underline-offset-8"
                  : "text-muted hover:text-white"
              }`}
            >
              {item.label}
            </Link>
          ))}
          <Link
            to={user ? "/portal" : "/auth/start?next=%2Fportal"}
            reloadDocument={!user}
            className="bg-white text-black px-5 py-2 rounded-full text-[10px] font-medium hover:opacity-90 transition-all"
          >
            {user ? "Profile" : "Login"}
          </Link>
          <button
            type="button"
            onClick={onThemeToggle}
            className="flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-white/5 text-white transition hover:bg-white/10"
            aria-label={
              theme === "dark" ? "Switch to day theme" : "Switch to night theme"
            }
          >
            {theme === "dark" ? (
              <SunMedium className="h-4 w-4" />
            ) : (
              <Moon className="h-4 w-4" />
            )}
          </button>
        </div>

        <div className="flex items-center gap-4 xl:hidden">
          <button
            type="button"
            onClick={onThemeToggle}
            className="flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-white/5 text-white"
            aria-label={
              theme === "dark" ? "Switch to day theme" : "Switch to night theme"
            }
          >
            {theme === "dark" ? (
              <SunMedium className="h-4 w-4" />
            ) : (
              <Moon className="h-4 w-4" />
            )}
          </button>
          <button
            className="text-white"
            onClick={() => setIsOpen(!isOpen)}
            aria-label="Open navigation"
          >
            {isOpen ? <X /> : <Menu />}
          </button>
        </div>
      </div>

      {/* Mobile nav items */}
      {isOpen && (
        <div className="fixed inset-0 z-[80] xl:hidden">
          <button
            className="absolute inset-0 bg-black/70"
            onClick={() => setIsOpen(false)}
            aria-label="Close menu"
          />
          <div className="absolute top-0 right-0 h-screen w-[min(22rem,85vw)] bg-black border-l border-white/10 p-6 flex flex-col gap-5 animate-in slide-in-from-right duration-200 shadow-2xl">
            <div className="flex items-center justify-between border-b border-white/10 pb-5">
              <BrandIdentity />
              <button
                onClick={() => setIsOpen(false)}
                className="text-white"
                aria-label="Close menu"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {navItems.map((item) => (
              <Link
                key={item.path}
                to={item.path}
                onClick={() => setIsOpen(false)}
                className={`text-[11px] uppercase font-medium transition-all tracking-[0.2em] flex items-center gap-3 ${
                  isActive(item.path)
                    ? "text-white underline underline-offset-4"
                    : "text-muted hover:text-white"
                }`}
              >
                <item.icon className="w-4 h-4" />
                {item.label}
              </Link>
            ))}
            <Link
              to={user ? "/portal" : "/auth/start?next=%2Fportal"}
              reloadDocument={!user}
              onClick={() => setIsOpen(false)}
              className="bg-white text-black py-3 rounded-full text-center text-[10px] font-medium tracking-widest uppercase transition-all"
            >
              {user ? "Profile" : "Login"}
            </Link>
          </div>
        </div>
      )}
    </nav>
  );
};

const routeSeo: Record<
  string,
  { title: string; description: string; canonical: string }
> = {
  "/": {
    title:
      "Maysa Cosmetic UK | Luxury Makeup Bags, Vanity Cases & Cosmetic Pouches",
    description:
      "Shop Maysa Cosmetic UK luxury makeup bags, velvet cosmetic pouches, vanity cases, mirror cosmetic bags and travel makeup organizers with UK delivery.",
    canonical: "https://maysacosmetic.uk/",
  },
  "/shop": {
    title: "Luxury Makeup Bags UK | Maysa Cosmetic Shop",
    description:
      "Browse Maysa Cosmetic luxury makeup bags, velvet pouches, waterproof beach cosmetic bags, mirror cosmetic bags and structured vanity cases.",
    canonical: "https://maysacosmetic.uk/shop",
  },
  "/summer-offer": {
    title: "Summer Cosmetic Bag Offer | Maysa Cosmetic UK",
    description:
      "Discover the Maysa Cosmetic summer beach cosmetic bag offer with clear handled bags, poolside visuals, makeup storage details and SUMMER30 discount.",
    canonical: "https://maysacosmetic.uk/summer-offer",
  },
  "/checkout": {
    title: "Secure Checkout | Maysa Cosmetic UK",
    description:
      "Complete Maysa Cosmetic UK checkout with recipient address, UK region delivery, PayPal gateway or offline bank transfer.",
    canonical: "https://maysacosmetic.uk/checkout",
  },
  "/affiliate": {
    title: "Affiliate Portal | Maysa Cosmetic UK",
    description:
      "Manage Maysa Cosmetic affiliate links, referral coupons, tracked sales and commission statistics.",
    canonical: "https://maysacosmetic.uk/affiliate",
  },
  "/about": {
    title: "About Maysa Cosmetic UK | Luxury Cosmetic Bag Brand",
    description:
      "Learn about Maysa Cosmetic UK, a luxury cosmetic bag brand designing refined makeup pouches, vanity cases and travel organizers.",
    canonical: "https://maysacosmetic.uk/about",
  },
  "/news": {
    title: "Maysa Cosmetic Journal | Makeup Bag Guides & Beauty Storage",
    description:
      "Read Maysa Cosmetic guides about luxury makeup bags, velvet pouch care, travel cosmetic organizers, mirror cases and UK delivery updates.",
    canonical: "https://maysacosmetic.uk/news",
  },
  "/seo": {
    title: "Maysa Cosmetic SEO Guide | Luxury Makeup Bags UK",
    description:
      "Internal SEO guide for Maysa Cosmetic covering luxury makeup bags, vanity cases, cosmetic pouches, UK delivery and Google-ready internal links.",
    canonical: "https://maysacosmetic.uk/seo",
  },
  "/maysa-cosmetic-seo-guide": {
    title: "Maysa Cosmetic SEO Guide | Luxury Makeup Bags UK",
    description:
      "Crawler-readable internal SEO content for Maysa Cosmetic with cosmetic bag keywords, trust signals, sitemap support and internal links.",
    canonical: "https://maysacosmetic.uk/maysa-cosmetic-seo-guide",
  },
  "/return-policy": {
    title: "Return Policy | Maysa Cosmetic UK",
    description:
      "Review Maysa Cosmetic UK return policy for luxury makeup bags, cosmetic pouches, vanity cases and travel organizers.",
    canonical: "https://maysacosmetic.uk/return-policy",
  },
  "/terms-and-conditions": {
    title: "Terms and Conditions | Maysa Cosmetic UK",
    description:
      "Read Maysa Cosmetic UK terms and conditions for orders, checkout, delivery, returns and customer account use.",
    canonical: "https://maysacosmetic.uk/terms-and-conditions",
  },
};

const setMetaTag = (
  selector: string,
  attr: "content" | "href",
  value: string,
) => {
  const tag = document.head.querySelector(selector);
  if (tag) tag.setAttribute(attr, value);
};

const SeoMetaManager: React.FC = () => {
  const location = useLocation();

  useEffect(() => {
    const seo = routeSeo[location.pathname] || routeSeo["/"];
    document.title = seo.title;
    setMetaTag('meta[name="description"]', "content", seo.description);
    setMetaTag('meta[property="og:title"]', "content", seo.title);
    setMetaTag('meta[property="og:description"]', "content", seo.description);
    setMetaTag('meta[property="og:url"]', "content", seo.canonical);
    setMetaTag('meta[name="twitter:title"]', "content", seo.title);
    setMetaTag('meta[name="twitter:description"]', "content", seo.description);
    setMetaTag('link[rel="canonical"]', "href", seo.canonical);
  }, [location.pathname]);

  return null;
};

const socialLinks = [
  {
    label: "Instagram",
    href: "https://www.instagram.com/maysacosmetic/",
    icon: Instagram,
  },
  {
    label: "Company LinkedIn",
    href: "https://www.linkedin.com/company/maysacosmetic",
    icon: Linkedin,
  },
  {
    label: "Management LinkedIn",
    href: "https://www.linkedin.com/in/mahya-ahmadi-395776215/",
    icon: Linkedin,
  },
  {
    label: "YouTube",
    href: "https://www.youtube.com/@Maysacosmetic",
    icon: Youtube,
  },
  {
    label: "X",
    href: "https://x.com/maysacosmetic",
    icon: Twitter,
  },
];

const App: React.FC = () => {
  const hydrateUser = (account: any) =>
    account
      ? {
          ...account,
          points: account.points || 0,
          orders: getOrdersForUser(account.id).length,
        }
      : null;

  const [user, setUser] = useState<any>(null);
  const [authError, setAuthError] = useState("");
  useEffect(() => {
    if (surface() === "admin") return;
    void refreshCustomer()
      .then((account) => setUser(hydrateUser(account)))
      .catch(() =>
        setAuthError("Account service is unavailable. Please retry."),
      );
  }, []);
  const [showLogin, setShowLogin] = useState(false);
  const [showSummerOffer, setShowSummerOffer] = useState(false);
  const [theme, setTheme] = useState<"dark" | "light">(() =>
    localStorage.getItem("maysa_theme") === "light" ? "light" : "dark",
  );
  const [messages, setMessages] = useState<any[]>(() => {
    const account = getCurrentUser();
    return account ? getLiveChatMessagesForUser(account.id) : [];
  });
  const [unreadChatCount, setUnreadChatCount] = useState(0);

  const refreshLiveChat = (account = getCurrentUser()) => {
    if (!account?.id) {
      setMessages([]);
      setUnreadChatCount(0);
      return;
    }
    setMessages(getLiveChatMessagesForUser(account.id));
    setUnreadChatCount(getUnreadUserChatCount(account.id));
  };

  useEffect(() => {
    refreshLiveChat(user);
    const previousUnread = { current: getUnreadUserChatCount(user?.id || "") };
    const handleChatUpdate = () => {
      const nextUnread = user?.id ? getUnreadUserChatCount(user.id) : 0;
      refreshLiveChat(user);
      if (nextUnread > previousUnread.current) {
        playNotificationSound();
      }
      previousUnread.current = nextUnread;
    };
    const pollServer = window.setInterval(() => {
      if (!user?.id) return;
      syncLiveChatFromServer(user.id)
        .then(() => handleChatUpdate())
        .catch(() => {});
    }, 2500);
    window.addEventListener(liveChatEventName, handleChatUpdate);
    window.addEventListener("storage", handleChatUpdate);
    return () => {
      window.clearInterval(pollServer);
      window.removeEventListener(liveChatEventName, handleChatUpdate);
      window.removeEventListener("storage", handleChatUpdate);
    };
  }, [user?.id]);

  useEffect(() => {
    localStorage.setItem("maysa_theme", theme);
  }, [theme]);

  const login = (_customDetails?: any) => {
    void refreshCustomer()
      .then((account) => {
        setUser(hydrateUser(account));
        setShowLogin(false);
        setAuthError("");
      })
      .catch(() => setAuthError("Could not refresh your account."));
  };
  const logout = () => {
    void logoutCurrentUser()
      .then(() => {
        setUser(null);
        setMessages([]);
        setUnreadChatCount(0);
      })
      .catch(() => setAuthError("Sign-out failed. Please retry."));
  };

  const addMessage = (text: string, sender: "user" | "admin" = "user") => {
    if (!text.trim()) return;
    if (!user?.id && sender === "user") {
      window.location.href = "/portal";
      return;
    }
    const account = user || getCurrentUser();
    if (!account?.id) return;
    void addLiveChatMessage({
      text,
      sender,
      userId: account.id,
      userName: account.name || account.username || "Maysa customer",
      userEmail: account.email || "customer@maysacosmetic.uk",
    })
      .then(() => refreshLiveChat(account))
      .catch(() => setAuthError("Message could not be sent. Please retry."));
  };

  return (
    <AuthContext.Provider value={{ user, login, logout, messages, addMessage }}>
      <SiteProvider>
        <Router>
          <HostnameRoutes
            surface={surface()}
            authentication={<UserPortal />}
            administration={
              <Suspense
                fallback={
                  <p className="min-h-screen bg-black text-white p-10">
                    Loading administrator sign in...
                  </p>
                }
              >
                <AdminDashboard />
              </Suspense>
            }
          >
            <StorefrontSurface>
              <SeoMetaManager />
              <div
                className={`min-h-screen flex flex-col bg-background selection:bg-white selection:text-black ${theme === "light" ? "theme-light" : "theme-dark"}`}
              >
                <Header
                  user={user}
                  theme={theme}
                  onThemeToggle={() =>
                    setTheme((current) =>
                      current === "dark" ? "light" : "dark",
                    )
                  }
                />
                {authError && (
                  <div
                    role="alert"
                    className="bg-amber-950 p-4 text-center text-sm"
                  >
                    {authError}
                  </div>
                )}
                <main className="flex-grow">
                  <Suspense fallback={<p className="p-10">Loading?</p>}>
                    <Routes>
                      <Route path="/" element={<Landing />} />
                      <Route path="/shop" element={<Shop />} />
                      <Route path="/summer-offer" element={<SummerOffer />} />
                      <Route path="/checkout" element={<Checkout />} />
                      <Route path="/affiliate" element={<AffiliatePortal />} />
                      <Route path="/portal/*" element={<UserPortal />} />
                      <Route
                        path="/about"
                        element={
                          <ManagedPage slug="about" fallback={<About />} />
                        }
                      />
                      <Route path="/about-us" element={<About />} />
                      <Route path="/news" element={<News />} />
                      <Route path="/seo" element={<SeoGuide />} />
                      <Route
                        path="/maysa-cosmetic-seo-guide"
                        element={<SeoGuide />}
                      />
                      <Route
                        path="/maysacosmetic-uk-maysa-velvet-makeup-bags"
                        element={<News />}
                      />
                      <Route path="/open-house-makeup-bag" element={<News />} />
                      <Route
                        path="/international-shipping-maysa"
                        element={<News />}
                      />
                      <Route path="/mirror-cosmetic-bags" element={<News />} />
                      <Route
                        path="/terms-and-conditions"
                        element={
                          <ManagedPage
                            slug={window.location.pathname.slice(1)}
                            fallback={<Policies />}
                          />
                        }
                      />
                      <Route path="/return-policy" element={<Policies />} />
                      <Route path="/products/:slug" element={<Shop />} />
                      <Route path="/news/:slug" element={<News />} />
                      <Route
                        path="/privacy-policy"
                        element={<ManagedPage slug="privacy-policy" />}
                      />
                      <Route
                        path="*"
                        element={
                          <div className="p-16">
                            <h1>Page not found</h1>
                            <Link to="/">Return home</Link>
                          </div>
                        }
                      />
                    </Routes>
                  </Suspense>
                </main>

                <PwaInstall />
                {/* Support Chat */}
                <SupportChat
                  user={user}
                  messages={messages}
                  unreadCount={unreadChatCount}
                  onOpen={() => {
                    if (user?.id) {
                      void markUserChatRead(user.id).catch(() => {});
                      refreshLiveChat(user);
                    }
                  }}
                  onSendMessage={(t, sender: "user" | "admin" = "user") =>
                    addMessage(t, sender)
                  }
                />

                {/* Login Modal */}
                {showLogin && (
                  <div className="fixed inset-0 z-[200] flex items-center justify-center p-6 bg-black/95 backdrop-blur-2xl">
                    <div className="w-full max-w-sm bg-surface border border-white/10 rounded-[48px] p-12 text-center space-y-10 animate-in zoom-in-95 duration-500">
                      <div className="space-y-4">
                        <Zap className="w-12 h-12 text-white mx-auto animate-pulse" />
                        <BrandIdentity />
                        <h2 className="text-3xl font-medium uppercase tracking-tighter italic">
                          Join Maysa.
                        </h2>
                        <p className="text-[10px] text-muted font-normal tracking-[0.3em] uppercase">
                          Access your Maysa profile, orders, and support.
                        </p>
                      </div>

                      <button
                        onClick={login}
                        className="w-full bg-white text-black py-5 rounded-full font-medium text-[10px] tracking-[0.2em] uppercase flex items-center justify-center gap-4 hover:scale-105 transition-all shadow-2xl"
                      >
                        <BrandIdentity />
                        Continue With Maysa Account
                      </button>

                      <button
                        onClick={() => setShowLogin(false)}
                        className="text-[9px] text-muted font-medium tracking-widest uppercase hover:text-white"
                      >
                        Browse as Guest
                      </button>
                    </div>
                  </div>
                )}

                {showSummerOffer && (
                  <div
                    className="fixed inset-0 z-[220] flex items-center justify-center p-6 bg-black/85 backdrop-blur-xl"
                    onClick={() => setShowSummerOffer(false)}
                  >
                    <div
                      className="relative w-full max-w-md bg-[#101012] border border-white/20 rounded-[32px] p-8 text-center space-y-6 shadow-2xl"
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
                      <Gift className="w-11 h-11 text-white mx-auto" />
                      <div className="space-y-3">
                        <span className="text-[10px] font-medium uppercase tracking-[0.35em] text-white">
                          Summer Special
                        </span>
                        <h3 className="text-2xl font-medium uppercase font-serif text-white">
                          Waterproof Beach Cosmetic Bags
                        </h3>
                        <p className="text-sm text-slate-300 leading-relaxed">
                          Summer waterproof beach makeup bags with 30% discount.
                        </p>
                      </div>
                      <Link
                        to="/summer-offer"
                        onClick={() => setShowSummerOffer(false)}
                        className="block w-full bg-white text-black rounded-full py-4 text-[10px] font-medium uppercase tracking-widest"
                      >
                        View Offer
                      </Link>
                    </div>
                  </div>
                )}

                <ManagedPage
                  slug="footer"
                  fallback={
                    <footer className="bg-black py-20 px-8 mt-20 border-t border-white/5 relative z-10">
                      <div className="container mx-auto max-w-7xl grid grid-cols-1 md:grid-cols-2 xl:grid-cols-12 gap-10 items-start">
                        <div className="xl:col-span-3 space-y-4">
                          <Link
                            to="/"
                            className="flex items-center gap-2 max-w-max active:scale-95 transition-transform"
                          >
                            <BrandIdentity />
                          </Link>
                          <p className="text-[10px] uppercase text-slate-400 leading-relaxed tracking-wider max-w-sm">
                            Maysa Cosmetic creates original premium cosmetic bag
                            designs, combining modern elegance, purposeful
                            organization, and travel-ready function.
                          </p>
                          <p className="font-serif text-[11px] text-zinc-500 italic max-w-sm">
                            Designed by our creative team and produced with
                            specialist OEM and ODM manufacturing partners.
                          </p>
                        </div>

                        <div className="xl:col-span-3 space-y-4">
                          <h4 className="text-[10px] font-medium uppercase tracking-widest text-[#7A7A80]">
                            Company
                          </h4>
                          <div className="flex flex-col gap-2.5 text-[10.5px] font-normal text-slate-400 uppercase tracking-wide">
                            <Link
                              to="/about"
                              className="hover:text-white transition-colors"
                            >
                              About Us
                            </Link>
                            <Link
                              to="/about#our-story"
                              className="hover:text-white transition-colors"
                            >
                              Our Story
                            </Link>
                            <Link
                              to="/about#mission-vision"
                              className="hover:text-white transition-colors"
                            >
                              Mission & Vision
                            </Link>
                            <Link
                              to="/about#manufacturing"
                              className="hover:text-white transition-colors"
                            >
                              Manufacturing
                            </Link>
                            <Link
                              to="/about#partnership"
                              className="hover:text-white transition-colors"
                            >
                              Business Partnership
                            </Link>
                            <Link
                              to="/about#careers"
                              className="hover:text-white transition-colors"
                            >
                              Careers
                            </Link>
                            <Link
                              to="/about#contact"
                              className="hover:text-white transition-colors"
                            >
                              Contact
                            </Link>
                          </div>
                        </div>

                        <div className="xl:col-span-3 rounded-[24px] border border-white/10 bg-white/[0.03] p-6">
                          <p className="font-serif text-xl leading-snug text-white">
                            Want to know more about Maysa Cosmetic?
                          </p>
                          <Link
                            to="/about"
                            className="mt-5 inline-flex items-center gap-2 text-xs text-white hover:gap-3 transition-all"
                          >
                            Learn More <ArrowRight className="h-4 w-4" />
                          </Link>
                        </div>

                        <div className="xl:col-span-3 space-y-4">
                          <h4 className="text-[10px] font-medium uppercase tracking-widest text-[#7A7A80]">
                            Registered Hub
                          </h4>
                          <p className="text-[9.5px] text-slate-400 uppercase tracking-wider leading-relaxed">
                            Maysa Cosmetic Ltd
                            <br />
                            86-90 Paul Street
                            <br />
                            London, England
                            <br />
                            EC2A 4NE
                            <br />
                            Company number{" "}
                            <a
                              href="https://find-and-update.company-information.service.gov.uk/company/16595155"
                              target="_blank"
                              rel="noreferrer"
                              className="text-white underline underline-offset-4"
                            >
                              16595155
                            </a>
                          </p>
                          <div className="flex items-center gap-2 pt-1">
                            {socialLinks.map((item) => (
                              <a
                                key={item.label}
                                href={item.href}
                                target="_blank"
                                rel="noreferrer"
                                aria-label={item.label}
                                title={item.label}
                                className="w-9 h-9 rounded-full border border-white/10 bg-white/[0.03] text-slate-300 hover:text-white hover:border-white/30 transition-colors flex items-center justify-center"
                              >
                                <item.icon className="w-4 h-4" />
                              </a>
                            ))}
                          </div>
                        </div>
                      </div>

                      <div className="border-t border-white/5 mt-16 pt-8 text-center text-[9px] uppercase tracking-[0.3em] text-slate-600 flex flex-col sm:flex-row justify-between items-center max-w-7xl mx-auto gap-4">
                        <p>
                          © 2026 MAYSA COSMETIC LTD. ALL SECURED RIGHTS
                          RESERVED.
                        </p>
                        <p className="font-mono">UK REGISTERED COMPANY</p>
                      </div>
                    </footer>
                  }
                />
              </div>
            </StorefrontSurface>
          </HostnameRoutes>
        </Router>
      </SiteProvider>
    </AuthContext.Provider>
  );
};

export default App;
