import React from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  CheckCircle2,
  Search,
  ShoppingBag,
  Sparkles,
} from "lucide-react";

const sections = [
  {
    title: "Luxury makeup bags with useful structure",
    body: [
      "Maysa Cosmetic is built around a clear product idea: a makeup bag should be beautiful enough to sit on a dressing table and practical enough to travel through everyday life. The collection focuses on luxury makeup bags, velvet cosmetic pouches, structured vanity cases, waterproof beach cosmetic bags, mirror cosmetic bags, satin scarf sets and travel makeup organizers for customers who want refinement without losing function. Every page of the site connects those product groups together so a visitor can move from the homepage to the shop, from the shop to delivery information, from delivery information to policy details, and from policy details back to the account area where orders and tracking can be managed.",
      "For search engines, this structure matters because the site is not a loose group of visual cards. It explains what Maysa Cosmetic sells, where it sells, how UK delivery works, why the materials matter and which internal page answers each customer question. Someone searching for cosmetic bags UK can discover the main product archive. Someone looking for a velvet makeup bag can reach the shop and compare velvet pouches, vanity cases and cosmetic organizers. Someone comparing mirror cosmetic bags can read the journal and then move to the catalog. This internal SEO page supports that discovery by giving Google Ads, Google AdSense review and organic search crawlers a single, readable, internally linked explanation of the store.",
      "The product language on this site is intentionally consistent. A cosmetic pouch is described as a compact bag for daily essentials. A vanity case is described as a more structured case for bottles, brushes and palettes. A travel makeup organizer is described as a practical layout for movement, packing and daily use. A waterproof beach cosmetic bag is described as a seasonal, easy-care option for holidays and summer routines. These phrases are repeated naturally because they match real shopping intent rather than forced keyword stuffing.",
    ],
  },
  {
    title: "Why internal linking helps Maysa Cosmetic search visibility",
    body: [
      "Internal linking is one of the strongest ways to help a crawler understand a small ecommerce site. The homepage introduces the Maysa Cosmetic brand and the visual identity. The shop page contains the commercial product catalog. The about page explains the company, location, contact context and brand promise. The news journal supports long-tail searches around materials, use cases, cosmetic storage, travel routines and new product stories. The terms and return policy pages add trust signals for Google Ads and AdSense review because they show that the store is not a thin landing page. The account page is blocked from crawling in robots.txt because private customer areas should not be indexed.",
      "This page links to the main product archive, the about page, the news journal, the return policy, the terms and conditions and selected article routes. That helps a crawler find the full site path without relying only on JavaScript navigation. It also helps customers move through the journey naturally. A buyer can learn about velvet material, open the luxury makeup bag catalog, check delivery and return rules, then create an account only when ready. The site therefore supports both informational intent and purchase intent.",
      "A healthy internal SEO structure is especially useful for paid traffic. Google Ads reviewers look for clear navigation, meaningful product information, visible policies and a consistent business identity. Google AdSense reviewers look for enough original content, useful page purpose and accessible navigation. A store that only shows product images can look thin. A store that explains materials, shipping, product use cases, customer account features and policies is easier to understand. That is why this page contains long-form text, not hidden keyword blocks.",
    ],
  },
  {
    title: "Product categories Google can understand",
    body: [
      "The Maysa shop is organized around cosmetic bags and related storage accessories. The phrase luxury makeup bags describes the premium commercial category. Velvet cosmetic pouches describes the tactile material and smaller format. Vanity cases describes structured bags with more capacity. Travel makeup organizers describes the customer need: keeping cosmetics, brushes, palettes and daily-care products protected while moving. Mirror cosmetic bags describes a useful feature for touch-ups and daily routines. Waterproof beach cosmetic bags describes a seasonal product group for summer, beach bags and holiday use.",
      "This categorization is useful because search engines need more than a brand name. They need a relationship between the brand and the product type. Maysa Cosmetic should be associated with cosmetic bags UK, makeup bags UK, luxury cosmetic pouches, velvet makeup bag, vanity case, travel organizer, waterproof cosmetic bag, mirror cosmetic case and handmade cosmetic bag. The site should not try to rank for unrelated beauty terms. It should build topical authority around storage, travel, cosmetic organization, premium bag materials and UK delivery.",
      "Each product page or product card should continue using descriptive alt text and names. A product image should not only say image or bag. It should mention the visible product type, such as velvet cosmetic pouch, royal vanity case, mirror cosmetic bag, waterproof beach makeup bag or travel cosmetic organizer. Those descriptions support image search and product discovery while staying natural for customers using screen readers.",
    ],
  },
  {
    title: "Trust signals for Google Ads and AdSense review",
    body: [
      "Trust is part of SEO, even when it is not a direct keyword. A real store needs visible contact information, a clear about page, transparent terms, a return policy, brand consistency, secure checkout language and a customer account area. Maysa Cosmetic now has internal routes for the shop, profile, news, about, terms and return policy. The robots file allows public pages and blocks private account/admin pages. The sitemap lists the important public URLs. The homepage and footer include internal navigation, which helps both users and crawlers.",
      "For Google Ads, the store should keep product claims honest. Luxury should mean material quality, design finish, packaging detail or structured product presentation. Waterproof should be used only for products intended for beach or water-resistant use. Handmade should be used where the product copy supports it. Delivery claims should match actual checkout behavior. Return-policy claims should match the return page. Keeping copy consistent across the homepage, shop, policy pages and metadata reduces review friction.",
      "For AdSense, the site benefits from original editorial content. The news journal and this SEO page are useful because they explain product care, travel use, material differences, storage routines and buyer guidance. A site that offers only thin product grids may be harder to approve. A site that offers useful long-form guidance, clear navigation and original copy is easier for crawlers and reviewers to classify.",
    ],
  },
  {
    title: "UK delivery, checkout and customer profile relevance",
    body: [
      "Maysa Cosmetic focuses on UK delivery and customer account management. The checkout collects delivery address details during the checkout flow, not before the customer chooses to order. That is better for user experience because customers can browse first, choose a product, review price and shipping, then provide the necessary address and payment information. The profile area stores customer orders, address details and affiliate information for the signed-in account. This creates a consistent customer journey from product discovery to checkout to order tracking.",
      "From an SEO point of view, delivery and checkout explanations should be visible in public copy without exposing private data. Search engines should understand that the site offers UK delivery, order tracking, online gateway and offline payment options. They should not index customer profiles or admin dashboards. That is why the public content explains the process while robots.txt blocks private routes. The sitemap focuses on public pages only.",
      "Internal links can support this journey. A customer reading about travel makeup organizers can click to the shop. A customer reading return details can go back to terms. A customer reading brand information can explore the news journal. A customer ready to buy can open the product archive. Each link is useful to a person and meaningful to a crawler.",
    ],
  },
  {
    title: "Long-tail search topics for cosmetic bag buyers",
    body: [
      "Long-tail search is important for a niche store. Many customers do not search only for Maysa Cosmetic. They search for best makeup bag for travel, luxury cosmetic pouch for handbag, waterproof makeup bag for beach, velvet vanity case UK, cosmetic bag with mirror, makeup organizer for brushes, small cosmetic bag for daily essentials, premium gift makeup bag, and cosmetic travel case for bottles. This site can answer those searches by connecting product copy, journal content and internal links.",
      "A daily handbag customer usually wants a compact pouch with a reliable zipper, a soft lining and enough structure to protect lipstick, powder, compact mirror and small skincare items. A travel customer usually wants more room, compartments, wipe-clean surfaces and a shape that packs well inside luggage. A gifting customer usually cares about presentation, texture, distinctive pattern and perceived quality. A professional or frequent makeup user may prefer a vanity case with stronger structure and better separation for brushes and palettes.",
      "Maysa Cosmetic should continue publishing articles around these questions. Suggested topics include how to choose a cosmetic bag for travel, how to clean velvet cosmetic pouches, what to pack in a summer beach makeup bag, why a vanity case is useful for daily organization, how mirror cosmetic bags help with touch-ups, and how to choose a luxury makeup bag as a gift. Each article should link back to the shop and to the relevant policy or about page where appropriate.",
    ],
  },
  {
    title: "Technical SEO foundation",
    body: [
      "The technical SEO foundation includes a descriptive title, meta description, canonical URL, Open Graph tags, Twitter card tags, robots directives, structured data, sitemap and robots.txt. The site also updates route-specific metadata in the browser so each public route has a relevant title and description. Static crawlers still receive the base index metadata, while modern crawlers and social previews can read updated route metadata after the application loads.",
      "The sitemap lists the homepage, shop, about page, news journal, policy pages and SEO guide. It also includes article-style routes that support topical content. The robots file points crawlers to the sitemap and blocks private routes such as admin and portal. The structured data in the HTML identifies Maysa Cosmetic as an organization, website and store. This combination gives search engines a clearer picture of the site purpose.",
      "A sitemap is not a ranking guarantee. It is a discovery file. The real ranking work comes from useful content, strong internal linking, fast pages, trustworthy policies, accurate product descriptions and consistent public information. This page is designed to support that by giving search engines a deep text source connected to the rest of the site.",
    ],
  },
  {
    title: "Content update plan for ongoing SEO",
    body: [
      "SEO should be updated as the product catalog changes. When a new velvet makeup bag, vanity case, scarf set or waterproof cosmetic bag is added, the product name, alt text, category and any related article links should be reviewed. When a new article is published, it should link to the shop and one relevant informational page. When policies change, the sitemap lastmod date should be updated. When brand contact details change, the about page and structured data should be updated together.",
      "The best automatic SEO pattern for this Vite site is a route-aware metadata manager combined with a maintained sitemap. The route-aware manager updates title, description, canonical and social tags as users navigate. The sitemap gives crawlers the public route list. The internal SEO page provides long-form topical depth. The footer and navigation provide site-wide linking. Together, these pieces help Google understand the store as a complete cosmetic bag ecommerce brand rather than a single visual landing page.",
      "Maysa Cosmetic should keep its copy focused on real strengths: luxury cosmetic bags, velvet pouches, vanity cases, travel organizers, UK delivery, refined design, customer profiles, order tracking, policy transparency and original editorial guidance. That is the foundation that can support organic search, Google Ads review and Google AdSense evaluation over time.",
    ],
  },
];

const internalLinks = [
  { to: "/", label: "Maysa Cosmetic homepage" },
  { to: "/shop", label: "Shop luxury makeup bags" },
  { to: "/about", label: "About Maysa Cosmetic UK" },
  { to: "/news", label: "Beauty bag journal" },
  { to: "/return-policy", label: "Return policy" },
  { to: "/terms-and-conditions", label: "Terms and conditions" },
  { to: "/mirror-cosmetic-bags", label: "Mirror cosmetic bags guide" },
  {
    to: "/international-shipping-maysa",
    label: "UK delivery and shipping article",
  },
];

const SeoGuide: React.FC = () => {
  return (
    <article className="min-h-screen bg-[#0B0B0C] text-white">
      <header className="border-b border-white/10 bg-black px-6 py-16">
        <div className="mx-auto max-w-6xl space-y-6">
          <div className="flex items-center gap-3 text-white/70">
            <Search className="h-5 w-5" />
            <span className="text-[10px] uppercase tracking-[0.35em]">
              Internal SEO Knowledge Base
            </span>
          </div>
          <h1 className="max-w-4xl font-serif text-4xl font-normal leading-tight md:text-6xl">
            Maysa Cosmetic UK SEO guide for luxury makeup bags, vanity cases and
            cosmetic pouches
          </h1>
          <p className="max-w-3xl text-sm leading-7 text-slate-300">
            A crawler-readable internal content page for Maysa Cosmetic, built
            with natural keywords, useful product explanations, AdSense and
            Google Ads trust signals, and direct internal hyperlinks to the
            public pages of the site.
          </p>
          <div className="flex flex-wrap gap-3">
            {internalLinks.slice(0, 4).map((item) => (
              <Link
                key={item.to}
                to={item.to}
                className="rounded-full border border-white/15 px-4 py-2 text-[11px] uppercase tracking-widest text-slate-200 hover:border-white hover:text-white"
              >
                {item.label}
              </Link>
            ))}
          </div>
        </div>
      </header>

      <div className="mx-auto grid max-w-6xl grid-cols-1 gap-12 px-6 py-14 lg:grid-cols-[1fr_18rem]">
        <div className="space-y-12">
          {sections.map((section) => (
            <section
              key={section.title}
              className="space-y-5 border-b border-white/10 pb-10"
            >
              <h2 className="font-serif text-2xl font-normal text-white md:text-3xl">
                {section.title}
              </h2>
              {section.body.map((paragraph) => (
                <p
                  key={paragraph.slice(0, 48)}
                  className="text-sm leading-8 text-slate-300"
                >
                  {paragraph}
                </p>
              ))}
            </section>
          ))}

          <section className="rounded-3xl border border-white/10 bg-white/[0.03] p-7">
            <div className="flex items-center gap-3">
              <Sparkles className="h-5 w-5" />
              <h2 className="font-serif text-2xl font-normal">
                Recommended next actions
              </h2>
            </div>
            <ul className="mt-5 space-y-3 text-sm leading-7 text-slate-300">
              <li className="flex gap-3">
                <CheckCircle2 className="mt-1 h-4 w-4 flex-none text-white" />
                Submit `https://maysacosmetic.uk/sitemap.xml` in Google Search
                Console after upload.
              </li>
              <li className="flex gap-3">
                <CheckCircle2 className="mt-1 h-4 w-4 flex-none text-white" />
                Keep product names, image alt text and internal links aligned
                when new cosmetic bags are added.
              </li>
              <li className="flex gap-3">
                <CheckCircle2 className="mt-1 h-4 w-4 flex-none text-white" />
                Use policy pages and about-page details as trust signals for
                Google Ads and AdSense review.
              </li>
            </ul>
          </section>
        </div>

        <aside className="space-y-5 lg:sticky lg:top-28 lg:self-start">
          <div className="rounded-3xl border border-white/10 bg-[#101012] p-5">
            <div className="flex items-center gap-2 text-white">
              <ShoppingBag className="h-4 w-4" />
              <h2 className="text-sm font-normal uppercase tracking-widest">
                Internal links
              </h2>
            </div>
            <nav className="mt-5 flex flex-col gap-3">
              {internalLinks.map((item) => (
                <Link
                  key={item.to}
                  to={item.to}
                  className="group flex items-center justify-between rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-3 text-xs text-slate-300 hover:border-white/30 hover:text-white"
                >
                  <span>{item.label}</span>
                  <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
                </Link>
              ))}
            </nav>
          </div>
        </aside>
      </div>
    </article>
  );
};

export default SeoGuide;
