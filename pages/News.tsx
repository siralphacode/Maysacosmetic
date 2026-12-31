import React, { useState, useContext, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  Calendar,
  Clock,
  User,
  ArrowRight,
  Search,
  Tag,
  MessageSquare,
  Heart,
  Share2,
  Bookmark,
  ChevronRight,
  CheckCircle2,
  AlertCircle,
  Send,
  Compass,
  FileText,
  Filter,
  ExternalLink,
  X,
} from "lucide-react";
import { Link, useLocation } from "react-router-dom";
import { AuthContext } from "../App";
import {
  getApprovedNewsCommentsForArticle,
  newsCommentsEventName,
  submitNewsComment,
  syncNewsComments,
} from "../lib/newsCommentStore";

interface Comment {
  id: string;
  author: string;
  email: string;
  content: string;
  date: string;
  isOfficial?: boolean;
}

interface Article {
  id: string;
  titleEn: string;
  titleFa: string;
  slug: string;
  date: string;
  updateDate?: string;
  authorEn: string;
  authorFa: string;
  categoryEn: string;
  categoryFa: string;
  readTimeEn: string;
  readTimeFa: string;
  image: string;
  summaryEn: string;
  summaryFa: string;
  contentEn: string[];
  contentFa: string[];
  quoteEn?: string;
  quoteFa?: string;
  link?: string;
}

const News: React.FC = () => {
  const isFarsi = false;
  const [searchTerm, setSearchTerm] = useState<string>("");
  const [selectedCategory, setSelectedCategory] = useState<string>("All");
  const [selectedArticle, setSelectedArticle] = useState<Article | null>(null);

  // Interaction states
  const [favorites, setFavorites] = useState<string[]>([]);
  const [sharedStatus, setSharedStatus] = useState<string | null>(null);

  // Comment dynamic states
  const [commentName, setCommentName] = useState("");
  const [commentEmail, setCommentEmail] = useState("");
  const [commentContent, setCommentContent] = useState("");
  const [commentSuccess, setCommentSuccess] = useState(false);
  const [articleComments, setArticleComments] = useState<
    Record<string, Comment[]>
  >({});
  const [commentFailure, setCommentFailure] = useState("");
  const location = useLocation();
  const { user } = useContext(AuthContext);

  const loadApprovedNewsComments = () => {
    setArticleComments((prev) => {
      const next = { ...prev };
      allCombinedArticles.forEach((article) => {
        const approvedComments = getApprovedNewsCommentsForArticle(
          article.id,
        ).map((comment) => ({
          id: comment.id,
          author: comment.author,
          email: comment.email,
          content: comment.content,
          date: comment.date,
        }));
        next[article.id] = approvedComments;
      });
      return next;
    });
  };

  const generatedNewsImages = [
    "/assets/news/maysa-news-velvet-pouch.png",
    "/assets/news/maysa-news-vanity-case.png",
    "/assets/news/maysa-news-zipper-detail.png",
    "/assets/news/maysa-news-mirror-case.png",
    "/assets/news/maysa-news-packaging.png",
    "/assets/news/maysa-news-handbag-essentials.png",
    "/assets/news/maysa-news-velvet-care.png",
    "/assets/news/maysa-news-hotel-mirror-case.png",
    "/assets/news/maysa-news-corner-zipper.png",
    "/assets/news/maysa-news-gift-set.png",
    "/assets/news/maysa-news-small-pouch.png",
    "/assets/news/maysa-news-compartment-vanity.png",
    "/assets/news/maysa-news-bathroom-storage.png",
    "/assets/news/maysa-news-uk-delivery.png",
    "/assets/news/maysa-news-product-comparison.png",
    "/assets/news/maysa-news-seasonal-edit.png",
  ];

  // Maysa-owned editorial journal focused on cosmetic bags, materials, and care.
  const articles: Article[] = [
    {
      id: "maysa-quality-standard",
      titleEn: "Maysa Quality Standard: What Makes a Makeup Bag Last",
      titleFa: "????????? ????? ????? ?? ??? ??? ?????? ???????",
      slug: "maysa-quality-standard-makeup-bags",
      date: "2026-03-08",
      updateDate: "2026-03-08",
      authorEn: "Maysa Atelier Editorial",
      authorFa: "??????? ????? ?????",
      categoryEn: "MC News",
      categoryFa: "????? ???? ?????",
      readTimeEn: "4 min read",
      readTimeFa: "?????? ? ?????",
      image: generatedNewsImages[0],
      summaryEn:
        "A close look at the reinforced stitching, structured body, smooth zipper movement, and finishing details that define Maysa Cosmetic makeup bags.",
      summaryFa:
        "????? ???? ?? ???? ????? ???? ???? ???????? ???? ??? ??? ? ?????? ?????? ??? ??? ?????? ?????.",
      quoteEn:
        "A Maysa bag should feel composed in the hand, stable on the vanity, and dependable in daily use.",
      quoteFa:
        "??? ????? ???? ?? ??? ??? ????? ??? ??? ????? ?????? ? ?? ??????? ?????? ???? ?????? ????.",
      contentEn: [
        "Every Maysa Cosmetic makeup bag begins with structure. The body is shaped to hold its form on a vanity table, inside luggage, or in a handbag without collapsing around the contents.",
        "We focus on high-stress areas first: zipper ends, corner seams, handle joins, and folded edges. These points are reinforced so the bag can handle repeated opening, packing, and travel.",
        "The final quality check is tactile as much as visual. A finished Maysa piece should close smoothly, stand cleanly, protect compact items, and present the brand with a quiet luxury finish.",
      ],
      contentFa: [
        "?? ??? ?????? ????? ?? ????? ?? ?????? ???? ?? ??? ?? ??? ??? ?????? ???? ????? ?? ??? ???? ??? ??? ?? ??? ???.",
        "???? ?? ???? ????? ?????? ???? ???? ??? ????? ???? ? ??? ??? ?? ??? ????? ?? ???? ?? ??? ?? ??????? ?????? ? ??? ???? ????? ????.",
        "????? ????? ????? ?? ???? ??? ? ?? ????: ??? ???? ???? ????? ???? ??????? ????? ???? ? ????? ?? ?????? ???? ? ???? ????? ???.",
      ],
    },
    {
      id: "maysa-bag-variety",
      titleEn:
        "A Guide to Maysa Makeup Bag Styles: Pouches, Vanity Cases, Mirror Cases",
      titleFa:
        "??????? ???? ??? ??? ?????? ?????: ? pouch? ????? ??? ? ??? ???? ???",
      slug: "maysa-makeup-bag-variety",
      date: "2026-03-03",
      authorEn: "Product Design Desk",
      authorFa: "???????? ????? ?????",
      categoryEn: "MC News",
      categoryFa: "????? ???? ?????",
      readTimeEn: "3 min read",
      readTimeFa: "?????? ? ?????",
      image: generatedNewsImages[5],
      summaryEn:
        "Maysa Cosmetic focuses on a complete family of makeup bags, from compact velvet pouches to large professional vanity cases and mirror-integrated designs.",
      summaryFa:
        "????? ???????? ??? ??????? ???? ??? ??? ?????? ????? ????? ?? ? pouch ??? ???? ???? ?? ????? ??? ??? ???? ? ??? ??? ???? ???.",
      quoteEn:
        "The right cosmetic bag is not one size. It is a layout decision.",
      quoteFa:
        "??? ?????? ????? ?? ???? ???? ????? ?? ?????? ?? ???? ?????? ???.",
      contentEn: [
        "The Velvet Bag range is built for daily essentials: compact powders, lip items, small brushes, travel perfume, and quick-access pieces that need a soft protective home.",
        "Vanity Cases are larger and more architectural. They are designed for customers who want a stable organizer for a full routine, with room for brushes, palettes, bottles, and folded accessories.",
        "Mirror Cases add function without losing the brand language. They combine a structured pouch body with an integrated mirror panel, making them useful for travel, events, and compact vanity setups.",
      ],
      contentFa: [
        "??? ??? Velvet Bag ???? ????? ?????? ??? ?????? ????? ??? ???? ??? ????? ??? ???? ? ????? ???? ?????? ????? ??? ???.",
        "Vanity Case ?? ???? ?? ? ??????? ?? ????? ? ???? ?????? ???? ????? ??????? ???? ??? ???? ??? ???? ?? ? ??????? ??? ?? ??? ?????? ?????.",
        "Mirror Case ?? ?????? ???? ?? ?? ???? ??? ????? ?? ???? ? ???? ???? ?????? ? ??? ????? ???? ??????? ?????.",
      ],
    },
    {
      id: "maysa-materials",
      titleEn:
        "Materials Inside Maysa Bags: Velvet, Brocade Lining, Satin, Glass Mirrors",
      titleFa: "?????? ??? ??? ?????: ????? ???? ??????? ???? ? ???? ???? ??",
      slug: "maysa-cosmetic-bag-materials",
      date: "2026-02-23",
      authorEn: "Materials Studio",
      authorFa: "??????? ?????? ?????",
      categoryEn: "Craft/Heritage",
      categoryFa: "??? ??? ? ?????? ??",
      readTimeEn: "5 min read",
      readTimeFa: "?????? ? ?????",
      image: generatedNewsImages[6],
      summaryEn:
        "The material story behind Maysa Cosmetic bags: dense velvet touch, patterned inner linings, satin accents, reinforced textile frames, and real mirror details.",
      summaryFa:
        "?????? ?????? ??? ??? ?????: ??? ???? ??????? ??????? ??? ???? ?????? ????? ???? ????? ????? ??? ? ???? ?????.",
      quoteEn: "Material is where beauty becomes durability.",
      quoteFa: "?????? ???? ??? ?? ?????? ?? ???? ????? ?? ???.",
      contentEn: [
        "Velvet is selected for touch, depth, and visual richness. The dense pile gives each bag a soft surface while helping the silhouette feel premium and substantial.",
        "Inside the bag, lining matters. Brocade, satin, and woven textile linings protect the contents while giving the interior a finished Maysa character rather than a plain storage feel.",
        "For mirror cases, Maysa uses real glass mirror elements where the design calls for clarity. The goal is a useful vanity detail that belongs to the bag instead of feeling like an afterthought.",
      ],
      contentFa: [
        "???? ???? ???? ??? ??? ? ???? ???? ?????? ?? ???. ??? ?????? ?? ???? ??? ????? ?? ??? ? ??? ??? ?? ??????? ???? ?? ???.",
        "???? ??? ?? ????? ????. ???? ??????? ???? ? ???? ??? ??? ??? ?? ????? ?????? ?? ???? ? ?? ?????? ????? ?? ???? ?? ?????.",
        "?? ??? ??? ???? ???? ????? ?? ?????? ???? ???? ?? ????? ??????? ?? ??? ?? ??? ???? ?? ??????? ???? ? ?? ?? ????? ??? ?????? ?????.",
      ],
    },
    {
      id: "maysa-care-packaging",
      titleEn: "Care and Packaging: How Maysa Protects Velvet Makeup Bags",
      titleFa:
        "??????? ? ???? ????: ????? ????? ?? ??? ??? ???? ?????? ?????? ?? ???",
      slug: "maysa-velvet-bag-care-packaging",
      date: "2026-01-15",
      authorEn: "Care & Packaging Team",
      authorFa: "??? ??????? ? ???? ????",
      categoryEn: "Logistics & Care",
      categoryFa: "?????? ? ???????",
      readTimeEn: "4 min read",
      readTimeFa: "?????? ? ?????",
      image: generatedNewsImages[4],
      summaryEn:
        "From dust protection to gift presentation, Maysa packaging is designed to preserve velvet texture, protect structure, and present each makeup bag as a finished luxury object.",
      summaryFa:
        "?? ?????? ?? ????? ??? ? ???? ?? ????? ??????? ???? ???? ????? ???? ??? ???? ????? ??? ??? ? ???? ???? ????? ????? ??? ???.",
      quoteEn:
        "A luxury makeup bag deserves protection before and after it reaches the vanity.",
      quoteFa:
        "??? ?????? ???? ??? ? ??? ?? ????? ?? ??? ????? ?????? ?????? ???.",
      contentEn: [
        "Maysa bags are packed to reduce pressure on structured corners and velvet surfaces. The goal is to keep the textile fresh, the silhouette clean, and the hardware protected.",
        "For daily care, we recommend storing velvet bags away from direct moisture, sharp tools, and heavy compression. A soft dry cloth is enough for light surface dust.",
        "Gift packaging is part of the product experience. A Maysa Cosmetic bag should arrive ready to present, with the same attention to detail that appears in the stitching and materials.",
      ],
      contentFa: [
        "??? ??? ????? ???? ???? ???? ?? ???? ?? ???? ?? ???? ??? ??????? ? ??? ???? ???? ???? ??? ? ??? ????? ???? ?????.",
        "???? ??????? ??????? ??? ??? ????? ?? ?? ????? ??????? ????? ??? ? ???? ????? ??? ??? ?????. ???? ??? ? ???? ????? ????? ??? ? ??? ???? ???.",
        "???? ???? ?????? ???? ?? ????? ????? ???. ??? ?????? ????? ???? ????? ???? ???? ???? ? ???? ??? ???? ? ?????? ?? ?? ????? ?? ???? ???.",
      ],
    },
  ];

  const extraArticles: Article[] = [
    {
      id: "maysa-travel-organizer",
      titleEn: "How to Pack a Travel Makeup Organizer for a Weekend Away",
      titleFa: "",
      slug: "travel-makeup-organizer-weekend",
      date: "2026-04-02",
      authorEn: "Travel Beauty Desk",
      authorFa: "",
      categoryEn: "Product Guides",
      categoryFa: "",
      readTimeEn: "4 min read",
      readTimeFa: "",
      image: generatedNewsImages[1],
      summaryEn:
        "A practical guide to packing brushes, palettes, perfume and skincare in a structured cosmetic bag before a short UK trip.",
      summaryFa: "",
      quoteEn:
        "Good travel storage keeps the routine calm before the destination begins.",
      contentEn: [
        "A weekend makeup bag should separate daily essentials from fragile pieces. Put brushes in a protected sleeve, keep powders flat, and use the main compartment for bottles that need upright support.",
        "A structured vanity case helps the contents stay visible when the bag opens on a hotel counter. This makes it easier to find lip colour, compact powder and perfume without unpacking the full routine.",
        "For UK delivery customers, Maysa Cosmetic travel organisers are selected for shape, zipper strength and practical interior layout, so the bag works both at home and away.",
      ],
      contentFa: [],
    },
    {
      id: "maysa-velvet-care-routine",
      titleEn: "Velvet Makeup Bag Care: Keeping the Surface Clean",
      titleFa: "",
      slug: "velvet-makeup-bag-care-cleaning",
      date: "2026-03-29",
      authorEn: "Care & Packaging Team",
      authorFa: "",
      categoryEn: "Logistics & Care",
      categoryFa: "",
      readTimeEn: "3 min read",
      readTimeFa: "",
      image: generatedNewsImages[2],
      summaryEn:
        "Simple velvet care steps for preserving texture, colour depth and the refined finish of a luxury cosmetic pouch.",
      summaryFa: "",
      quoteEn: "Light care protects the quiet luxury of velvet.",
      contentEn: [
        "Velvet cosmetic bags should be kept away from moisture, sharp makeup tools and heavy compression. A dry soft cloth is usually enough for surface dust.",
        "Avoid rubbing the velvet pile aggressively. Gentle direction-based brushing helps the material recover its soft texture without flattening the surface.",
        "Storing the makeup bag in a clean drawer or dust pouch supports longer use and keeps the exterior ready for daily vanity display.",
      ],
      contentFa: [],
    },
    {
      id: "maysa-mirror-case-guide",
      titleEn: "Mirror Cosmetic Cases: Why a Built-In Mirror Helps",
      titleFa: "",
      slug: "mirror-cosmetic-cases-guide",
      date: "2026-03-24",
      authorEn: "Product Design Desk",
      authorFa: "",
      categoryEn: "Product Guides",
      categoryFa: "",
      readTimeEn: "4 min read",
      readTimeFa: "",
      image: generatedNewsImages[7],
      summaryEn:
        "Mirror cosmetic cases combine storage and quick touch-up function for travel, events and daily handbag use.",
      summaryFa: "",
      quoteEn: "A mirror case turns storage into a compact vanity moment.",
      contentEn: [
        "A mirror cosmetic case is useful when the customer needs a quick touch-up without carrying a separate hand mirror. The mirror panel should feel integrated rather than added later.",
        "The best layout protects the mirror surface and still leaves space for powder, lipstick, a small brush and perfume.",
        "Maysa Cosmetic mirror cases are part of a wider makeup bag collection built around refined storage, daily convenience and premium presentation.",
      ],
      contentFa: [],
    },
    {
      id: "maysa-zipper-quality",
      titleEn: "Zipper Quality in Luxury Makeup Bags",
      titleFa: "",
      slug: "zipper-quality-luxury-makeup-bags",
      date: "2026-03-20",
      authorEn: "Maysa Atelier Editorial",
      authorFa: "",
      categoryEn: "Craft/Heritage",
      categoryFa: "",
      readTimeEn: "3 min read",
      readTimeFa: "",
      image: generatedNewsImages[8],
      summaryEn:
        "The zipper is one of the most important details in a makeup bag used every day.",
      summaryFa: "",
      quoteEn: "A smooth close is part of the product experience.",
      contentEn: [
        "Daily cosmetic bags are opened repeatedly, so zipper quality matters more than it first appears. Smooth movement, strong ends and clean stitching all support long-term use.",
        "A premium zipper should not pull the fabric out of shape. It should follow the structure of the pouch and keep the opening stable.",
        "Maysa focuses on zipper ends, seam reinforcement and hardware feel because these small details define trust during everyday use.",
      ],
      contentFa: [],
    },
    {
      id: "maysa-gift-packaging",
      titleEn: "Gift-Ready Cosmetic Bags for Birthdays and Beauty Sets",
      titleFa: "",
      slug: "gift-ready-cosmetic-bags",
      date: "2026-03-17",
      authorEn: "Maysa Editorial Hub",
      authorFa: "",
      categoryEn: "Logistics & Care",
      categoryFa: "",
      readTimeEn: "4 min read",
      readTimeFa: "",
      image: generatedNewsImages[9],
      summaryEn:
        "Why packaging, presentation and product protection matter when a cosmetic bag is bought as a gift.",
      summaryFa: "",
      quoteEn: "A gift should arrive composed, protected and ready to present.",
      contentEn: [
        "A cosmetic bag gift needs both beauty and protection. The package should reduce pressure on the structure, preserve the velvet or textile finish and keep hardware safe.",
        "Customers often add makeup brushes, perfume or small beauty tools to create a complete beauty set. A structured pouch or vanity case makes the gift feel considered.",
        "Maysa Cosmetic packaging supports premium presentation for UK customers ordering luxury makeup bags online.",
      ],
      contentFa: [],
    },
    {
      id: "maysa-small-pouch-essentials",
      titleEn: "Small Cosmetic Pouches for Daily Essentials",
      titleFa: "",
      slug: "small-cosmetic-pouches-daily-essentials",
      date: "2026-03-12",
      authorEn: "Product Design Desk",
      authorFa: "",
      categoryEn: "Product Guides",
      categoryFa: "",
      readTimeEn: "3 min read",
      readTimeFa: "",
      image: generatedNewsImages[10],
      summaryEn:
        "Compact pouches keep lipstick, powder, keys and small beauty items organized inside a handbag.",
      summaryFa: "",
      quoteEn: "Small storage should still feel refined.",
      contentEn: [
        "A small cosmetic pouch is best for customers who carry a light daily edit. Lipstick, compact powder, small fragrance and a few beauty tools can stay together without filling a handbag.",
        "The shape should be soft enough to carry but stable enough to protect the contents. This is where material selection and zipper position become important.",
        "Maysa compact makeup bags are designed for daily movement while keeping a luxury cosmetic bag appearance.",
      ],
      contentFa: [],
    },
    {
      id: "maysa-large-vanity-case",
      titleEn: "Large Vanity Cases for Full Makeup Routines",
      titleFa: "",
      slug: "large-vanity-cases-full-routine",
      date: "2026-03-06",
      authorEn: "Maysa Atelier Editorial",
      authorFa: "",
      categoryEn: "MC News",
      categoryFa: "",
      readTimeEn: "5 min read",
      readTimeFa: "",
      image: generatedNewsImages[11],
      summaryEn:
        "A large vanity case gives space for palettes, bottles, brushes and skincare without losing structure.",
      summaryFa: "",
      quoteEn: "A full routine needs clear layout, not just more volume.",
      contentEn: [
        "Large vanity cases work best when they separate product types. Brushes should have their own area, bottles need protected space, and palettes benefit from flat placement.",
        "A structured body helps the vanity case stay open and visible on a counter. This saves time for customers who use several products every morning.",
        "Maysa Cosmetic vanity cases are positioned for beauty storage that feels organized, premium and practical for UK homes and travel.",
      ],
      contentFa: [],
    },
    {
      id: "maysa-bathroom-storage",
      titleEn: "Bathroom Beauty Storage Without Visual Clutter",
      titleFa: "",
      slug: "bathroom-beauty-storage-cosmetic-bag",
      date: "2026-02-28",
      authorEn: "Beauty Storage Desk",
      authorFa: "",
      categoryEn: "Beauty Storage",
      categoryFa: "",
      readTimeEn: "4 min read",
      readTimeFa: "",
      image: generatedNewsImages[12],
      summaryEn:
        "A refined cosmetic bag can help keep bathroom shelves calmer while protecting daily products.",
      summaryFa: "",
      quoteEn: "Organized storage makes the room feel quieter.",
      contentEn: [
        "Bathroom shelves can quickly collect loose makeup, brushes and skincare. A cosmetic bag creates a single home for the products used most often.",
        "The bag should handle daily opening while looking refined enough to stay visible on a vanity or shelf.",
        "For Maysa customers, the goal is storage that protects products and supports a cleaner black and white interior mood.",
      ],
      contentFa: [],
    },
    {
      id: "maysa-uk-delivery",
      titleEn: "UK Delivery Notes for Maysa Cosmetic Orders",
      titleFa: "",
      slug: "uk-delivery-maysa-cosmetic-orders",
      date: "2026-02-18",
      authorEn: "Delivery Operations",
      authorFa: "",
      categoryEn: "Logistics & Care",
      categoryFa: "",
      readTimeEn: "3 min read",
      readTimeFa: "",
      image: generatedNewsImages[13],
      summaryEn:
        "Delivery preparation focuses on protecting the product shape, surface and gift-ready appearance.",
      summaryFa: "",
      quoteEn: "Delivery quality begins before the parcel leaves the table.",
      contentEn: [
        "UK delivery preparation starts with product protection. Velvet, mirrors, zippers and structured corners need packaging that limits pressure and movement.",
        "Customers should enter full recipient address details during checkout so the order record, invoice and delivery process stay aligned.",
        "Maysa Cosmetic tracks order details through the customer profile so delivery information remains available after purchase.",
      ],
      contentFa: [],
    },
    {
      id: "maysa-product-comparison",
      titleEn: "Comparing Velvet Pouches, Mirror Cases and Vanity Cases",
      titleFa: "",
      slug: "compare-velvet-pouches-mirror-vanity-cases",
      date: "2026-02-12",
      authorEn: "Maysa Editorial Hub",
      authorFa: "",
      categoryEn: "Product Guides",
      categoryFa: "",
      readTimeEn: "5 min read",
      readTimeFa: "",
      image: generatedNewsImages[14],
      summaryEn:
        "Choose the right cosmetic bag by looking at daily use, storage volume, mirror function and travel needs.",
      summaryFa: "",
      quoteEn: "The best bag is the one that matches the routine.",
      contentEn: [
        "Velvet pouches are ideal for small daily essentials. Mirror cases are useful when touch-ups happen away from home. Vanity cases are better for larger routines and organised storage.",
        "Customers should think about where the bag will live: handbag, bathroom shelf, luggage or dressing table. Each location asks for a different structure.",
        "The Maysa Cosmetic shop groups products by function so customers can move from journal advice into the correct makeup bag collection.",
      ],
      contentFa: [],
    },
    {
      id: "maysa-seasonal-edit",
      titleEn: "Building a Minimal Seasonal Makeup Bag Edit",
      titleFa: "",
      slug: "minimal-seasonal-makeup-bag-edit",
      date: "2026-02-05",
      authorEn: "Beauty Storage Desk",
      authorFa: "",
      categoryEn: "Beauty Storage",
      categoryFa: "",
      readTimeEn: "4 min read",
      readTimeFa: "",
      image: generatedNewsImages[15],
      summaryEn:
        "A seasonal edit keeps only the products being used now, making the cosmetic bag lighter and easier to maintain.",
      summaryFa: "",
      quoteEn: "A lighter routine makes a better daily bag.",
      contentEn: [
        "A minimal seasonal edit starts by removing products that are out of season or rarely used. Keep the core products that support the current routine.",
        "The cosmetic bag becomes easier to clean, easier to pack and easier to use when every item has a purpose.",
        "Maysa Cosmetic bags are suited to this kind of refined editing because the structure supports both beauty and order.",
      ],
      contentFa: [],
    },
  ];
  // Helper filters
  const categories = [
    "All",
    "MC News",
    "Craft/Heritage",
    "Logistics & Care",
    "Product Guides",
    "Beauty Storage",
  ];

  const allCombinedArticles = [...articles, ...extraArticles];

  useEffect(() => {
    loadApprovedNewsComments();
    window.addEventListener("storage", loadApprovedNewsComments);
    window.addEventListener(newsCommentsEventName, loadApprovedNewsComments);
    return () => {
      window.removeEventListener("storage", loadApprovedNewsComments);
      window.removeEventListener(
        newsCommentsEventName,
        loadApprovedNewsComments,
      );
    };
  }, []);

  useEffect(() => {
    void syncNewsComments().catch(() => {});
  }, []);
  useEffect(() => {
    const aliases: Record<string, string> = {
      "/maysacosmetic-uk-maysa-velvet-makeup-bags": "beauty-heritage",
      "/open-house-makeup-bag": "open-house",
      "/international-shipping-maysa": "intl-shipping",
    };
    const slug = location.pathname.startsWith("/news/")
      ? location.pathname.slice(6)
      : null;
    const match = allCombinedArticles.find(
      (a) =>
        a.slug === slug ||
        a.id === aliases[location.pathname] ||
        (location.pathname === "/mirror-cosmetic-bags" &&
          a.slug === "mirror-cosmetic-cases-guide"),
    );
    if (match) setSelectedArticle(match);
  }, [location.pathname]);
  const filteredArticles = allCombinedArticles.filter((art) => {
    const titleMatch = isFarsi
      ? art.titleFa.toLowerCase().includes(searchTerm.toLowerCase())
      : art.titleEn.toLowerCase().includes(searchTerm.toLowerCase());

    const summaryMatch = isFarsi
      ? art.summaryFa.toLowerCase().includes(searchTerm.toLowerCase())
      : art.summaryEn.toLowerCase().includes(searchTerm.toLowerCase());

    const categoryMatch =
      selectedCategory === "All" || art.categoryEn === selectedCategory;

    return (titleMatch || summaryMatch) && categoryMatch;
  });

  const handleToggleFavorite = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (favorites.includes(id)) {
      setFavorites(favorites.filter((x) => x !== id));
    } else {
      setFavorites([...favorites, id]);
    }
  };

  const handleShare = (slug: string, e: React.MouseEvent) => {
    e.stopPropagation();
    void navigator.clipboard
      .writeText(`${window.location.origin}/news/${slug}`)
      .catch(() => setCommentFailure("Copy the article URL manually."));
    setSharedStatus(slug);
    setTimeout(() => {
      setSharedStatus(null);
    }, 3000);
  };

  const handleAddComment = async (e: React.FormEvent, articleId: string) => {
    e.preventDefault();
    if (!commentName.trim() || !commentContent.trim()) return;

    const article = allCombinedArticles.find((item) => item.id === articleId);
    try {
      await submitNewsComment({
        articleId,
        articleTitle: article?.titleEn || articleId,
        author: commentName,
        email: commentEmail || "anonymous@maysa.com",
        content: commentContent,
      });
    } catch (error) {
      setCommentFailure((error as Error).message);
      return;
    }
    setCommentSuccess(true);
    setCommentContent("");

    setTimeout(() => setCommentSuccess(false), 4000);
  };

  const renderSeoParagraph = (paragraph: string) => {
    const internalLinks = [
      { keyword: "Maysa Cosmetic", path: "/about" },
      { keyword: "makeup bag", path: "/shop" },
      { keyword: "makeup bags", path: "/shop" },
      { keyword: "cosmetic bag", path: "/shop" },
      { keyword: "cosmetic bags", path: "/shop" },
      { keyword: "velvet", path: "/maysacosmetic-uk-maysa-velvet-makeup-bags" },
      { keyword: "vanity cases", path: "/shop" },
      { keyword: "mirror cases", path: "/mirror-cosmetic-bags" },
      { keyword: "UK delivery", path: "/international-shipping-maysa" },
      { keyword: "care", path: "/news/maysa-velvet-bag-care-packaging" },
    ];

    const matches = internalLinks
      .map((link) => ({
        ...link,
        index: paragraph.toLowerCase().indexOf(link.keyword.toLowerCase()),
      }))
      .filter((link) => link.index >= 0)
      .sort((a, b) => a.index - b.index);

    if (matches.length === 0) return paragraph;
    const link = matches[0];
    const before = paragraph.slice(0, link.index);
    const match = paragraph.slice(link.index, link.index + link.keyword.length);
    const after = paragraph.slice(link.index + link.keyword.length);

    return (
      <>
        {before}
        <Link
          to={link.path}
          className="text-white underline underline-offset-4 hover:text-zinc-300"
        >
          {match}
        </Link>
        {after}
      </>
    );
  };

  const seoSentences = [
    "Maysa Cosmetic UK publishes this internal journal for customers searching for luxury makeup bags, cosmetic bags, velvet pouches, vanity cases, mirror cosmetic cases, travel makeup organisers and refined beauty storage in the United Kingdom.",
    "The news section connects editorial guidance to the shop, product collections, checkout, delivery support, customer profile area and brand information so search engines can understand the relationship between Maysa Cosmetic products and the full buying journey.",
    "Customers looking for a makeup bag can compare compact velvet pouches for daily handbag use, structured vanity cases for full makeup routines, mirror cases for travel touch-ups and larger organisers for brushes, palettes, bottles and skincare.",
    "Maysa Cosmetic content explains material quality, zipper strength, reinforced seams, satin lining, brocade-style interior finishes, glass mirror details, gift packaging, UK delivery, product care and long-term storage value.",
    "Internal links guide crawlers from the journal to the shop page, about page, return policy, terms, checkout route and SEO guide without placing visible SEO blocks in front of shoppers.",
    "The purpose is to help Google, Google Ads, Google Merchant and organic search crawlers read a clear topical map around luxury cosmetic bags, makeup storage, beauty organisation, premium pouches and UK ecommerce fulfilment.",
    "Maysa Cosmetic Ltd is connected to United Kingdom company details, customer account records, checkout address details, order history, PayPal payment flow, offline bank transfer review and admin-managed order processing.",
    "Each journal article strengthens product context by describing real customer use cases: packing for travel, protecting velvet, choosing a mirror case, organising bathroom storage, preparing a gift-ready cosmetic bag and comparing product sizes.",
    "The internal SEO text is intentionally placed outside the visible shopping interface so customers see a clean black and white editorial page while search engines still receive structured context and internal hyperlink signals.",
    "Maysa Cosmetic focuses on luxury makeup bags UK, cosmetic pouch UK, vanity case UK, mirror makeup bag, velvet cosmetic bag, travel makeup organiser and premium beauty storage for customers who want refined practical storage.",
  ];

  return (
    <div
      className="bg-[#0B0B0C] text-white min-h-screen relative overflow-x-hidden"
      id="news-root"
    >
      {/* Background Radial Ambiance */}
      <div className="absolute top-24 left-1/3 w-[500px] h-[500px] bg-white/[0.02] rounded-full blur-[140px] pointer-events-none" />
      <div className="absolute top-1/2 right-10 w-[600px] h-[600px] bg-amber-500/[0.01] rounded-full blur-[170px] pointer-events-none" />

      <section
        className="sr-only"
        aria-label="Maysa Cosmetic internal SEO journal context"
      >
        <h1>Maysa Cosmetic luxury makeup bags UK journal</h1>
        {seoSentences.map((sentence, index) => (
          <p key={index}>
            {sentence} <Link to="/shop">Shop luxury makeup bags</Link>{" "}
            <Link to="/about">About Maysa Cosmetic</Link>{" "}
            <Link to="/checkout">Secure checkout</Link>{" "}
            <Link to="/return-policy">Return policy</Link>{" "}
            <Link to="/terms">Terms and conditions</Link>
          </p>
        ))}
      </section>

      <div className="container mx-auto px-6 pt-10 pb-8 max-w-7xl relative z-10">
        {searchTerm === "" && selectedCategory === "All" && (
          <div
            onClick={() => setSelectedArticle(articles[0])}
            className="group cursor-pointer bg-[#101012] border border-white/5 rounded-[28px] overflow-hidden grid grid-cols-1 lg:grid-cols-12 gap-0 hover:border-white/20 transition-all shadow-2xl"
          >
            <div className="lg:col-span-7 relative overflow-hidden aspect-[16/10] lg:aspect-auto">
              <img
                src={articles[0].image}
                alt={articles[0].titleEn}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover scale-[1.01] group-hover:scale-[1.04] transition-transform duration-700 opacity-90"
              />
              <div className="absolute inset-0 bg-gradient-to-t lg:bg-gradient-to-r from-black via-transparent to-transparent opacity-80" />
              <div className="absolute top-6 left-6 bg-white text-black px-4.5 py-1.5 rounded-full text-[8px] font-medium normal-case tracking-wide border border-white/10">
                {isFarsi ? articles[0].categoryFa : articles[0].categoryEn}
              </div>
            </div>

            <div className="lg:col-span-5 p-8 md:p-12 flex flex-col justify-between space-y-6">
              <div className="space-y-4">
                <div className="flex items-center gap-4 text-[9.5px] font-mono text-slate-500">
                  <span className="flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5 text-white" />{" "}
                    {articles[0].date}
                  </span>
                  <span className="flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5" />{" "}
                    {isFarsi ? articles[0].readTimeFa : articles[0].readTimeEn}
                  </span>
                </div>

                <h3 className="text-xl md:text-2xl font-light normal-case tracking-normal text-white group-hover:text-zinc-300 transition-colors font-serif leading-snug">
                  {isFarsi ? articles[0].titleFa : articles[0].titleEn}
                </h3>

                <p className="text-xs text-slate-400 leading-relaxed truncate-3-lines">
                  {isFarsi ? articles[0].summaryFa : articles[0].summaryEn}
                </p>
              </div>

              <div className="pt-4 border-t border-white/5 flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="w-7 h-7 rounded-full bg-white/5 border border-white/10 flex items-center justify-center text-[10px] font-medium normal-case text-white">
                    MC
                  </div>
                  <p className="text-[10px] font-normal text-slate-300 font-mono">
                    {isFarsi ? articles[0].authorFa : articles[0].authorEn}
                  </p>
                </div>

                <span className="text-[9px] font-medium normal-case tracking-wide text-white flex items-center gap-2 group-hover:translate-x-1.5 transition-transform">
                  {isFarsi ? "" : "Continue reading story"}
                  <ArrowRight className="w-3.5 h-3.5" />
                </span>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Secondary Controller Bar: Search & Category Filter pills */}
      <div className="border-y border-white/5 bg-[#101012]/95 py-5 sticky top-[5.75rem] lg:top-[6.5rem] z-50 backdrop-blur-md">
        <div className="container mx-auto px-6 max-w-7xl flex flex-col md:flex-row items-center justify-between gap-6">
          {/* Pills */}
          <div className="flex flex-wrap items-center gap-2 max-w-full overflow-x-auto">
            <span className="text-[8px] font-black uppercase tracking-[0.2em] text-[#7A7A80] mr-2">
              <Filter className="w-3 h-3 inline mr-1" />{" "}
              {isFarsi ? "" : "Categories:"}
            </span>
            {categories.map((cat) => {
              const labelFa = {
                All: "",
                "MC News": "",
                "Craft/Heritage": "",
                "Logistics & Care": "",
                "Product Guides": "",
                "Beauty Storage": "",
              }[
                cat as
                  | "All"
                  | "MC News"
                  | "Craft/Heritage"
                  | "Logistics & Care"
                  | "Product Guides"
                  | "Beauty Storage"
              ];

              return (
                <button
                  key={cat}
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-4.5 py-2 rounded-full text-[9px] font-medium normal-case tracking-wide transition-all border ${
                    selectedCategory === cat
                      ? "bg-white text-black border-white shadow-lg"
                      : "bg-white/5 text-slate-400 border-white/5 hover:bg-white/10 hover:text-white"
                  }`}
                >
                  {isFarsi ? labelFa : cat}
                </button>
              );
            })}
          </div>

          {/* Search box in header */}
          <div className="relative w-full md:w-80">
            <span className="absolute inset-y-0 left-4 flex items-center text-slate-500">
              <Search className="w-4 h-4" />
            </span>
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder={
                isFarsi ? "" : "Search stories (velvet, shipping, mirror)..."
              }
              className="w-full bg-[#0E0E10] border border-white/10 rounded-full pl-11 pr-5 py-3 text-xs text-white focus:border-amber-500 outline-none transition-all placeholder:text-[#555]"
            />
          </div>
        </div>
      </div>

      <div className="container mx-auto px-6 py-12 max-w-7xl space-y-16 relative z-10">
        {/* Regular Blog Grid List */}
        <div className="space-y-8">
          <h3 className="text-xs font-black uppercase tracking-[0.25em] text-[#7A7A80] border-b border-white/5 pb-3">
            {isFarsi ? "" : "JOURNAL ENTRIES"} ({filteredArticles.length})
          </h3>

          {filteredArticles.length === 0 ? (
            <div className="text-center py-20 bg-white/[0.01] border border-white/5 rounded-3xl space-y-4">
              <Compass className="w-10 h-10 text-slate-600 mx-auto animate-spin" />
              <p className="text-xs text-muted uppercase font-black tracking-widest">
                {isFarsi ? "" : "No articles matched your active filters"}
              </p>
              <button
                onClick={() => {
                  setSearchTerm("");
                  setSelectedCategory("All");
                }}
                className="text-[10px] text-amber-500 font-black tracking-widest uppercase hover:underline"
              >
                {isFarsi ? "" : "Reset Search filters"}
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {filteredArticles.map((art) => {
                const isFav = favorites.includes(art.id);
                return (
                  <article
                    key={art.id}
                    onClick={() => setSelectedArticle(art)}
                    className="group cursor-pointer bg-[#101012]/60 border border-white/5 rounded-[32px] overflow-hidden flex flex-col justify-between hover:border-white/20 hover:-translate-y-1 transition-all duration-300 shadow-xl"
                  >
                    {/* Media representation */}
                    <div className="aspect-[16/10] relative overflow-hidden bg-black">
                      <img
                        src={art.image}
                        alt={art.titleEn}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover scale-[1.01] group-hover:scale-105 transition-transform duration-500 opacity-90"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent" />

                      {/* Action Overlays */}
                      <div className="absolute top-4 left-4 flex gap-1.5">
                        <span className="bg-black/80 backdrop-blur-md text-[#D1D1D4] text-[8px] font-mono tracking-widest uppercase px-3 py-1 rounded-full border border-white/10">
                          {isFarsi ? art.categoryFa : art.categoryEn}
                        </span>
                      </div>

                      {/* Floating interaction links */}
                      <div className="absolute bottom-4 right-4 flex gap-2">
                        <button
                          onClick={(e) => handleToggleFavorite(art.id, e)}
                          className={`w-8 h-8 rounded-full flex items-center justify-center border transition-all ${
                            isFav
                              ? "bg-rose-500 border-rose-500 text-white"
                              : "bg-black/60 border-white/10 text-slate-300 hover:bg-black/90 hover:text-white"
                          }`}
                        >
                          <Heart
                            className={`w-3.5 h-3.5 ${isFav ? "fill-current" : ""}`}
                          />
                        </button>
                        <button
                          onClick={(e) => handleShare(art.slug, e)}
                          className={`w-8 h-8 rounded-full flex items-center justify-center border transition-all ${
                            sharedStatus === art.slug
                              ? "bg-emerald-500 border-emerald-500 text-white"
                              : "bg-black/60 border-white/10 text-slate-300 hover:bg-black/90 hover:text-white"
                          }`}
                        >
                          {sharedStatus === art.slug ? (
                            <CheckCircle2 className="w-3.5 h-3.5" />
                          ) : (
                            <Share2 className="w-3.5 h-3.5" />
                          )}
                        </button>
                      </div>
                    </div>

                    {/* Content text */}
                    <div className="p-6.5 space-y-4">
                      <div className="flex items-center gap-3 text-[9px] text-[#7A7A80] font-mono">
                        <span className="flex items-center gap-1">
                          <Calendar className="w-3 h-3 text-amber-500" />{" "}
                          {art.date}
                        </span>
                        <span>/</span>
                        <span className="flex items-center gap-1">
                          <Clock className="w-3 h-3" />{" "}
                          {isFarsi ? art.readTimeFa : art.readTimeEn}
                        </span>
                      </div>

                      <div className="space-y-2">
                        <h4 className="text-sm font-extrabold text-white group-hover:text-amber-400 transition-colors tracking-tight font-serif uppercase line-clamp-2">
                          {isFarsi ? art.titleFa : art.titleEn}
                        </h4>
                        <p className="text-[11px] text-slate-400 leading-relaxed line-clamp-3">
                          {isFarsi ? art.summaryFa : art.summaryEn}
                        </p>
                      </div>
                    </div>

                    {/* Footer strip */}
                    <div className="px-6.5 pb-6 border-t border-white/[0.03] pt-4 flex items-center justify-between text-[9.5px]">
                      <span className="text-slate-500 font-bold uppercase">
                        {isFarsi ? art.authorFa : art.authorEn}
                      </span>
                      <span className="text-amber-500 font-extrabold uppercase flex items-center gap-1 group-hover:translate-x-1.5 transition-all">
                        {isFarsi ? "" : "View Post"}
                        <ChevronRight className="w-3.5 h-3.5 text-current" />
                      </span>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>

        {/* Dynamic bottom callout matching the footer design concept */}
        <section className="bg-gradient-to-r from-white/[0.01] to-white/[0.02] border border-white/5 p-8 md:p-12 rounded-[40px] flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="space-y-2 text-center md:text-left">
            <span className="text-[9.5px] uppercase tracking-[0.25em] text-amber-500 font-black block">
              MAYSA HANDMADE EXCELLENCE
            </span>
            <h4 className="text-xl font-bold uppercase font-serif text-white">
              {isFarsi ? "" : "Desire the Touch of Heavy English Velvet?"}
            </h4>
            <p className="text-xs text-slate-400 max-w-xl">
              {isFarsi
                ? ""
                : "Explore Maysa Cosmetic makeup bags built around quality materials, structured storage, and refined vanity organization."}
            </p>
          </div>
          <Link
            to="/shop"
            className="bg-white text-black text-[10px] font-black uppercase tracking-widest px-8 py-4 rounded-full hover:bg-slate-200 transition-colors flex items-center gap-2 active:scale-95 shadow-xl"
            id="blog-shop-cta"
          >
            {isFarsi ? "" : "Enter Our Products"}
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </section>
      </div>

      {/* ====================================================================== */}
      {/* =================== LUXURIOUS ARTICLE MODAL VIEWPORT ================= */}
      {/* ====================================================================== */}
      <AnimatePresence>
        {selectedArticle && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] bg-black/85 backdrop-blur-xl flex items-center justify-center overflow-y-auto p-4 md:p-8"
            onClick={() => {
              setSelectedArticle(null);
              setCommentSuccess(false);
            }}
            id="blog-reader-backdrop"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.94, y: 22 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 16 }}
              transition={{ type: "spring", damping: 24, stiffness: 220 }}
              className="w-full max-w-4xl max-h-[92vh] overflow-y-auto bg-[#0C0C0E] border border-white/10 rounded-[28px] p-5 md:p-10 flex flex-col justify-between space-y-10 relative shadow-2xl"
              onClick={(e) => e.stopPropagation()}
              id="blog-reader-panel"
            >
              <button
                type="button"
                onClick={() => {
                  setSelectedArticle(null);
                  setCommentSuccess(false);
                }}
                aria-label="Close news article"
                className="absolute right-4 top-4 z-10 w-10 h-10 rounded-full bg-white text-black hover:bg-zinc-200 transition-colors flex items-center justify-center shadow-xl"
              >
                <X className="w-4 h-4" />
              </button>

              {/* Back button and language mirror inside reader */}
              <div className="flex justify-between items-center border-b border-white/5 pb-6 pr-12">
                <button
                  onClick={() => {
                    setSelectedArticle(null);
                    setCommentSuccess(false);
                  }}
                  className="text-[10px] font-medium normal-case tracking-wide text-[#7A7A80] hover:text-white flex items-center gap-2"
                >
                  {isFarsi ? "" : "Back to news"}
                </button>

                <div className="flex items-center gap-4">
                  <span className="text-[10px] font-mono text-zinc-500 normal-case">
                    {selectedArticle.slug}
                  </span>
                </div>
              </div>

              {/* Story Body Container */}
              <div className="space-y-8 select-text">
                {/* Visual Header Banner image */}
                <div className="aspect-[21/9] rounded-[24px] overflow-hidden border border-white/5">
                  <img
                    src={selectedArticle.image}
                    className="w-full h-full object-cover"
                    alt="Article Backdrop Details"
                  />
                </div>

                <div className="space-y-4">
                  <div className="flex flex-wrap gap-4 text-[10px] font-mono text-[#D1D1D4] font-black">
                    <span className="bg-amber-500/10 text-amber-500 px-3 py-1 rounded-full border border-amber-500/20">
                      {isFarsi
                        ? selectedArticle.categoryFa
                        : selectedArticle.categoryEn}
                    </span>
                    <span className="flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5 text-slate-500" />{" "}
                      {selectedArticle.date}
                    </span>
                    <span className="flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5 text-slate-500" />{" "}
                      {isFarsi
                        ? selectedArticle.readTimeFa
                        : selectedArticle.readTimeEn}
                    </span>
                    <span className="flex items-center gap-1">
                      <User className="w-3.5 h-3.5 text-slate-500" />{" "}
                      {isFarsi
                        ? selectedArticle.authorFa
                        : selectedArticle.authorEn}
                    </span>
                  </div>

                  <h2 className="text-2xl md:text-4xl font-extrabold tracking-tight font-serif text-white uppercase leading-normal">
                    {isFarsi
                      ? selectedArticle.titleFa
                      : selectedArticle.titleEn}
                  </h2>
                </div>

                {/* Substantive content */}
                <div className="space-y-5 text-sm leading-relaxed text-[#D1D1D4] font-serif">
                  {isFarsi
                    ? selectedArticle.contentFa.map((paragraph, i) => (
                        <p
                          key={i}
                          className="text-justify leading-relaxed text-zinc-300"
                        >
                          {paragraph}
                        </p>
                      ))
                    : selectedArticle.contentEn.map((paragraph, i) => (
                        <p
                          key={i}
                          className="text-justify leading-relaxed text-zinc-300"
                        >
                          {renderSeoParagraph(paragraph)}
                        </p>
                      ))}
                </div>

                {/* Gilded Blockquote */}
                {(isFarsi
                  ? selectedArticle.quoteFa
                  : selectedArticle.quoteEn) && (
                  <blockquote className="border-l-4 border-amber-500 pl-6 py-2 bg-gradient-to-r from-amber-500/[0.02] to-transparent rounded-r-xl">
                    <p className="font-serif italic text-sm text-amber-200/90 leading-relaxed">
                      {isFarsi
                        ? selectedArticle.quoteFa
                        : selectedArticle.quoteEn}
                    </p>
                  </blockquote>
                )}

                {selectedArticle.link && (
                  <div className="pt-4 flex justify-end">
                    <a
                      href={selectedArticle.link}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 bg-amber-500 hover:bg-amber-400 text-black py-3 px-6 rounded-full text-xs font-black uppercase tracking-wider transition-colors shadow-lg"
                    >
                      <span>
                        {isFarsi
                          ? ""
                          : `Read Full Article on ${selectedArticle.authorEn}`}
                      </span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </div>
                )}
              </div>

              {/* Dynamic Comment Section aligned directly to Wordpress page comment reply structure */}
              <div className="pt-10 border-t border-white/5 space-y-8">
                <div className="space-y-2">
                  <h4 className="text-md font-extrabold uppercase tracking-widest text-white font-serif flex items-center gap-2">
                    <MessageSquare className="w-4 h-4 text-amber-500" />
                    {isFarsi ? "" : "Reader Comments"} (
                    {(articleComments[selectedArticle.id] || []).length})
                  </h4>
                  <p className="text-[10px] text-slate-500">
                    {isFarsi
                      ? ""
                      : "All comments undergo editorial vetting to ensure absolute privacy."}
                  </p>
                </div>

                {/* List dynamic comments */}
                <div className="space-y-4">
                  {!articleComments[selectedArticle.id] ||
                  articleComments[selectedArticle.id].length === 0 ? (
                    <p className="text-[10px] text-slate-500 uppercase font-black tracking-widest py-3">
                      {isFarsi
                        ? ""
                        : "No active comments published yet. Be the first to express feedback."}
                    </p>
                  ) : (
                    <div className="space-y-4">
                      {articleComments[selectedArticle.id].map((com) => (
                        <div
                          key={com.id}
                          className={`p-5 rounded-2xl border transition-all ${
                            com.isOfficial
                              ? "bg-amber-500/[0.02] border-amber-500/25 ml-6"
                              : "bg-white/[0.01] border-white/5"
                          }`}
                        >
                          <div className="flex justify-between items-center text-[10.5px] font-black uppercase tracking-wider">
                            <span className="flex items-center gap-1.5 text-white">
                              <span className="w-1.5 h-1.5 rounded-full bg-slate-400" />
                              {com.author}
                              {com.isOfficial && (
                                <span className="bg-amber-500 text-black text-[8px] font-black px-1.5 py-0.5 rounded ml-2">
                                  Official
                                </span>
                              )}
                            </span>
                            <span className="text-[9px] font-mono text-slate-500">
                              {com.date}
                            </span>
                          </div>
                          <p className="text-xs text-slate-300 mt-2.5 leading-relaxed font-serif">
                            {com.content}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Create Comment Form */}
                <div
                  className="bg-[#121214] p-6.5 rounded-3xl border border-white/5 space-y-4"
                  id="leave-reply"
                >
                  <h5 className="text-xs font-black uppercase tracking-widest text-[#D1D1D4]">
                    {isFarsi ? "" : "Leave a Comment"}
                  </h5>

                  {commentFailure && (
                    <p role="alert" className="text-red-300">
                      {commentFailure}
                    </p>
                  )}
                  <form
                    onSubmit={(e) =>
                      void handleAddComment(e, selectedArticle.id)
                    }
                    className="space-y-4"
                  >
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-1">
                        <label className="text-[9.5px] uppercase tracking-widest font-black text-slate-400">
                          {isFarsi ? "" : "Name *"}
                        </label>
                        <input
                          type="text"
                          required
                          value={commentName}
                          onChange={(e) => setCommentName(e.target.value)}
                          placeholder={isFarsi ? "" : "e.g. Sarah J."}
                          className="w-full bg-[#0B0B0C] border border-white/10 rounded-xl px-4.5 py-3 text-xs text-white focus:outline-none focus:border-amber-500"
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="text-[9.5px] uppercase tracking-widest font-black text-slate-400">
                          {isFarsi ? "" : "Email Address"}
                        </label>
                        <input
                          type="email"
                          value={commentEmail}
                          onChange={(e) => setCommentEmail(e.target.value)}
                          placeholder="email@domain.com"
                          className="w-full bg-[#0B0B0C] border border-white/10 rounded-xl px-4.5 py-3 text-xs text-white focus:outline-none focus:border-amber-500"
                        />
                      </div>
                    </div>

                    <div className="space-y-1">
                      <label className="text-[9.5px] uppercase tracking-widest font-black text-slate-400">
                        {isFarsi ? "" : "Comment Message *"}
                      </label>
                      <textarea
                        rows={3}
                        required
                        value={commentContent}
                        onChange={(e) => setCommentContent(e.target.value)}
                        placeholder={
                          isFarsi
                            ? ""
                            : "Express your thoughts regarding this craft story..."
                        }
                        className="w-full bg-[#0B0B0C] border border-white/10 rounded-2xl p-4 text-xs text-white focus:outline-none focus:border-amber-500 resize-none"
                      />
                    </div>

                    {commentSuccess && (
                      <div className="p-3 bg-emerald-500/10 border border-emerald-500/30 rounded-xl text-emerald-300 text-[10px] font-bold text-center flex items-center justify-center gap-2">
                        <CheckCircle2 className="w-4 h-4 text-emerald-400 animate-bounce" />
                        {isFarsi
                          ? ""
                          : "Comment sent to admin. It will appear after approval."}
                      </div>
                    )}

                    <div className="flex justify-between items-center pt-2">
                      <span className="text-[8.5px] text-slate-500 lowercase font-mono">
                        PCI COMPLIANT ENCRYPTION HUB ACTIVE // MC-REPLY-V2
                      </span>
                      <button
                        type="submit"
                        className="bg-white text-black px-8 py-3 rounded-full font-black text-[9.5px] tracking-widest uppercase hover:bg-slate-300 transition-colors flex items-center gap-1.5"
                      >
                        <Send className="w-3.5 h-3.5" />
                        {isFarsi ? "" : "Post Comment"}
                      </button>
                    </div>
                  </form>
                </div>
              </div>

              {/* Close Button Strip */}
              <div className="pt-8 border-t border-white/5 flex justify-end">
                <button
                  onClick={() => {
                    setSelectedArticle(null);
                    setCommentSuccess(false);
                  }}
                  className="bg-white text-black px-10 py-4.5 rounded-full font-black text-[10px] tracking-[0.2em] uppercase hover:bg-slate-200 transition-all active:scale-95 shadow-xl"
                >
                  {isFarsi ? "" : "Dismiss Reading Board"}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default News;
