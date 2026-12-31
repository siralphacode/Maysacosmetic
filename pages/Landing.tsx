import React, { useContext, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  CircleUserRound,
  Instagram,
  Menu,
  ShoppingCart,
  Twitter,
  X,
  Youtube,
} from "lucide-react";
import { AuthContext } from "../App";
import { SiteContext, ContentBlocks } from "../components/ManagedContent";

const heroSlides = [
  new URL("../slider/photo_2026-03-05_22-14-50.jpg", import.meta.url).href,
  new URL(
    "../slider/ChatGPT Image Mar 1, 2026, 06_31_47 PM.png",
    import.meta.url,
  ).href,
  new URL(
    "../slider/ChatGPT Image Mar 1, 2026, 07_00_20 PM.png",
    import.meta.url,
  ).href,
  new URL("../slider/image_2026-02-25_22-42-40.png", import.meta.url).href,
];

const Landing: React.FC = () => {
  const { user } = useContext(AuthContext);
  const { site, banners, pages } = useContext(SiteContext);
  const slides: string[] = banners?.length
    ? banners.map((b: any) => b.image)
    : heroSlides;
  const homepage = pages.find((p: any) => p.slug === "homepage");
  const [activeSlide, setActiveSlide] = useState(0);
  const [menuOpen, setMenuOpen] = useState(false);
  const goToSlide = (index: number) =>
    setActiveSlide((index + slides.length) % slides.length);
  const primaryNav = [
    ["Home", "/"],
    ["Products", "/shop"],
    ["About Us", "/about"],
    ["Manufacturing", "/about#manufacturing"],
    ["Business Partnership", "/about#partnership"],
    ["Blog", "/news"],
    ["Contact", "/about#contact"],
  ];

  useEffect(() => {
    const timer = window.setInterval(() => {
      setActiveSlide((current) => (current + 1) % slides.length);
    }, 5500);

    return () => window.clearInterval(timer);
  }, []);

  return (
    <div className="fixed inset-0 z-[150] overflow-y-auto bg-[#232323] text-white">
      {homepage && (
        <section className="relative z-20 p-8 mx-auto max-w-6xl">
          <ContentBlocks blocks={JSON.parse(homepage.content_json)} />
        </section>
      )}
      <section className="relative min-h-[calc(100vh-0px)] overflow-hidden bg-black">
        {slides.map((slide, index) => (
          <img
            key={slide}
            src={slide}
            alt={`Maysa luxury cosmetic bag campaign ${index + 1}`}
            className={`absolute inset-0 h-full w-full object-cover object-center saturate-75 contrast-90 transition-opacity duration-700 ${
              activeSlide === index ? "opacity-45" : "opacity-0"
            }`}
          />
        ))}
        <div className="absolute inset-0 bg-black/72" />
        <div className="absolute inset-x-0 top-0 z-20 border-b border-white/10 bg-black/12 backdrop-blur-[1px]">
          <div className="mx-auto flex h-[72px] max-w-[1180px] items-center justify-between px-6">
            <Link to="/" className="flex items-center">
              <img
                src={site.logo || "/LOGO.png"}
                alt="Maysa Cosmetic"
                className="h-14 w-auto object-contain"
              />
            </Link>

            <nav className="hidden items-center gap-5 text-[11px] text-white/80 xl:flex">
              {primaryNav.map(([label, path]) => (
                <Link
                  key={path}
                  to={path}
                  className="whitespace-nowrap transition hover:text-white"
                >
                  {label}
                </Link>
              ))}
            </nav>

            <div className="flex items-center gap-3">
              <Link
                to="/portal"
                className="flex h-10 items-center justify-center rounded-full bg-white px-5 text-[10px] font-medium text-black transition hover:bg-zinc-200"
                aria-label={user ? "Open profile" : "Login"}
              >
                {user ? "Profile" : "Login"}
              </Link>
              <button
                type="button"
                onClick={() => setMenuOpen(true)}
                className="text-white xl:hidden"
                aria-label="Open navigation"
              >
                <Menu className="h-6 w-6" />
              </button>
            </div>
          </div>
        </div>

        {menuOpen && (
          <div className="fixed inset-0 z-50 xl:hidden">
            <button
              type="button"
              className="absolute inset-0 bg-black/75"
              onClick={() => setMenuOpen(false)}
              aria-label="Close navigation"
            />
            <nav className="absolute right-0 top-0 flex h-full w-[min(22rem,88vw)] flex-col gap-6 border-l border-white/10 bg-[#141414] p-7">
              <div className="flex items-center justify-between border-b border-white/10 pb-5">
                <img
                  src={site.logo || "/LOGO.png"}
                  alt="Maysa Cosmetic"
                  className="h-12 w-auto object-contain"
                />
                <button
                  type="button"
                  onClick={() => setMenuOpen(false)}
                  aria-label="Close navigation"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              {primaryNav.map(([label, path]) => (
                <Link
                  key={path}
                  to={path}
                  onClick={() => setMenuOpen(false)}
                  className="text-sm text-white/75 transition hover:text-white"
                >
                  {label}
                </Link>
              ))}
            </nav>
          </div>
        )}

        <div className="absolute left-8 top-1/2 z-20 hidden -translate-y-1/2 flex-col gap-4 md:flex">
          <a
            href="https://www.instagram.com/maysacosmetic/"
            target="_blank"
            rel="noreferrer"
            aria-label="Instagram"
          >
            <Instagram className="h-4 w-4 text-white" />
          </a>
          <span className="text-xl leading-none text-white">×</span>
          <a
            href="https://www.linkedin.com/company/maysacosmetic"
            target="_blank"
            rel="noreferrer"
            aria-label="LinkedIn"
          >
            <span className="block h-4 w-4 rounded-sm border border-white text-center text-[9px] font-medium leading-[14px]">
              in
            </span>
          </a>
          <a
            href="https://www.youtube.com/@Maysacosmetic"
            target="_blank"
            rel="noreferrer"
            aria-label="YouTube"
          >
            <Youtube className="h-4 w-4 text-white" />
          </a>
          <a
            href="https://x.com/maysacosmetic"
            target="_blank"
            rel="noreferrer"
            aria-label="X"
          >
            <Twitter className="h-4 w-4 text-white" />
          </a>
        </div>

        <div className="relative z-10 flex min-h-screen items-center justify-center px-6 pt-20 text-center">
          <div className="max-w-5xl -translate-y-4 space-y-8">
            <p className="font-serif text-base font-light tracking-[0.08em] text-white/70 md:text-lg">
              Welcome to
            </p>
            <h1 className="font-serif text-5xl font-light leading-none tracking-[0.04em] text-white md:text-7xl lg:text-[82px]">
              Maysa Cosmetic
            </h1>
            <Link
              to="/shop"
              className="mx-auto flex h-12 w-fit items-center gap-8 rounded-full bg-white/25 py-1 pl-8 pr-1 font-serif text-sm font-light text-white backdrop-blur-md transition hover:bg-white/35"
            >
              View all bags
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-black">
                <ArrowRight className="h-5 w-5" />
              </span>
            </Link>
            <p className="font-serif text-sm font-light leading-relaxed tracking-[0.03em] text-white/90 md:text-base">
              Luxury cosmetic bags, velvet pouches, vanity cases, and travel
              organizers.
            </p>
          </div>
        </div>

        <div className="absolute bottom-12 left-8 z-20 flex items-center gap-5">
          {slides.map((slide, index) => (
            <button
              key={slide}
              type="button"
              onClick={() => goToSlide(index)}
              className={
                activeSlide === index
                  ? "h-5 w-5 rounded-full border-[6px] border-white"
                  : "h-4 w-4 rounded-full bg-white/30"
              }
              aria-label={`Slide ${index + 1}`}
            />
          ))}
        </div>

        <div className="absolute bottom-14 right-24 z-20 hidden gap-4 md:flex">
          <button
            type="button"
            onClick={() => goToSlide(activeSlide - 1)}
            className="flex h-11 w-11 items-center justify-center rounded-full border border-white/70 text-white"
            aria-label="Previous"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>
          <button
            type="button"
            onClick={() => goToSlide(activeSlide + 1)}
            className="flex h-11 w-11 items-center justify-center rounded-full border border-white/70 text-white"
            aria-label="Next"
          >
            <ArrowRight className="h-5 w-5" />
          </button>
        </div>

        <div className="absolute right-16 top-1/2 z-20 hidden -translate-y-1/2 md:block">
          <ArrowDown className="h-11 w-11 text-white/80" strokeWidth={1.2} />
        </div>
      </section>

      <section className="relative overflow-hidden border-y border-white/10 bg-[#eee9e2] px-6 py-24 text-[#171717] md:py-32">
        <div className="absolute -right-24 -top-32 h-96 w-96 rounded-full border border-black/10" />
        <div className="mx-auto max-w-[1180px]">
          <p className="mb-6 text-[11px] font-medium uppercase tracking-[0.28em] text-black/45">
            The company behind the designs
          </p>
          <div className="grid items-end gap-10 lg:grid-cols-12">
            <h2 className="font-serif text-4xl font-light leading-tight md:text-6xl lg:col-span-7">
              Discover the Story Behind Maysa Cosmetic
            </h2>
            <div className="space-y-7 lg:col-span-5">
              <p className="max-w-xl text-base leading-relaxed text-black/65">
                We create premium cosmetic bags with exclusive designs,
                combining elegance, innovation, and functionality for customers
                worldwide.
              </p>
              <Link
                to="/about"
                className="inline-flex items-center gap-5 rounded-full bg-black px-7 py-4 text-xs font-medium text-white transition hover:bg-black/80"
              >
                Learn More About Us <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      <footer className="relative bg-[#252525] px-6 py-20 text-[#8f969b]">
        <div className="mx-auto grid max-w-[1180px] grid-cols-1 gap-14 md:grid-cols-2 xl:grid-cols-4">
          <div className="space-y-6">
            <h2 className="text-xl font-medium text-white">Contact Us</h2>
            <div className="space-y-2 text-sm">
              <p>86-90 Paul Street, London, England, EC2A 4NE</p>
              <p>Mail: Info@Maysacosmetic.com</p>
            </div>
            <p className="text-sm">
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
            <div className="pt-2">
              <img
                src="./paypal-button.png"
                alt="PayPal checkout"
                className="h-14 w-auto object-contain"
              />
            </div>
          </div>

          <div className="space-y-6">
            <h2 className="text-xl font-medium text-white">Company</h2>
            <div className="flex flex-col gap-3 text-sm">
              <Link to="/about" className="hover:text-white">
                About Us
              </Link>
              <Link to="/about#our-story" className="hover:text-white">
                Our Story
              </Link>
              <Link to="/about#mission-vision" className="hover:text-white">
                Mission &amp; Vision
              </Link>
              <Link to="/about#manufacturing" className="hover:text-white">
                Manufacturing
              </Link>
              <Link to="/about#partnership" className="hover:text-white">
                Business Partnership
              </Link>
              <Link to="/about#careers" className="hover:text-white">
                Careers
              </Link>
              <Link to="/about#contact" className="hover:text-white">
                Contact
              </Link>
            </div>
          </div>

          <div className="space-y-6">
            <h2 className="text-xl font-medium text-white">
              About Maysa Cosmetic
            </h2>
            <Link to="/about" className="group block w-fit">
              <img
                src={site.logo || "/LOGO.png"}
                alt="Maysa Cosmetic"
                className="h-36 w-36 object-contain transition-opacity group-hover:opacity-85"
              />
            </Link>
            <p className="max-w-xs text-sm leading-relaxed">
              Maysa Cosmetic is a design-led brand creating original luxury
              cosmetic bags, vanity cases, and beauty organizers with specialist
              production partners.
            </p>
          </div>

          <div className="rounded-[28px] border border-white/10 bg-white/[0.04] p-7">
            <p className="font-serif text-2xl leading-snug text-white">
              Want to know more about Maysa Cosmetic?
            </p>
            <Link
              to="/about"
              className="mt-8 inline-flex items-center gap-3 text-sm text-white transition hover:gap-5"
            >
              Learn More <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>

        <div className="mx-auto mt-16 max-w-[1180px] text-sm text-[#686f73]">
          Copyright © 2024 MAYSA COSMETIC Ltd.
        </div>
      </footer>
    </div>
  );
};

export default Landing;
