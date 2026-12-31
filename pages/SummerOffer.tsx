import React from "react";
import { Link } from "react-router-dom";
import {
  Droplets,
  Sparkles,
  ShieldCheck,
  ShoppingBag,
  SunMedium,
} from "lucide-react";

const heroImage = "/assets/maysa-summer-clear-bag-main.png";
const galleryImages = [
  "/assets/maysa-summer-clear-bag-main.png",
  "/assets/maysa-summer-clear-bag-zipper.png",
  "/assets/maysa-summer-clear-bag-interior.png",
  "/assets/maysa-summer-clear-bag-beach.png",
];

const details = [
  { label: "Product", value: "MAYSA Clear Beach Beauty Case" },
  { label: "Price", value: "GBP 68 before summer discount" },
  { label: "Summer code", value: "SUMMER30" },
  { label: "Offer", value: "30% off this summer beach cosmetic bag" },
  {
    label: "Use",
    value: "Pool, beach club, holiday travel, daily summer makeup",
  },
  { label: "Size", value: "24cm x 16cm x 8cm with transparent carry handle" },
];

const SummerOffer: React.FC = () => {
  return (
    <div className="min-h-screen bg-[#f6fbff] text-[#111113]">
      <section className="relative overflow-hidden bg-[#dff4ff]">
        <img
          src={heroImage}
          alt="Maysa Cosmetic transparent handled summer cosmetic bag on beach sand"
          className="absolute inset-0 h-full w-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-white/92 via-white/58 to-white/8" />
        <div className="relative mx-auto flex min-h-[calc(100vh-5rem)] max-w-7xl items-center px-6 py-16 sm:px-8 lg:px-12">
          <div className="max-w-xl space-y-7">
            <div className="inline-flex items-center gap-2 rounded-full border border-sky-200 bg-white/70 px-4 py-2 text-[11px] font-medium text-sky-900 shadow-sm">
              <SunMedium className="h-4 w-4" />
              Summer Special
            </div>
            <div className="space-y-4">
              <h1 className="font-serif text-4xl leading-tight text-[#151517] md:text-6xl">
                Clear Beach Beauty Case
              </h1>
              <p className="max-w-lg text-sm leading-7 text-[#3c4852] md:text-base">
                A clear handled cosmetic bag made for sunny days, beach clubs
                and travel-ready makeup. Keep lipstick, compact powder, brushes,
                perfume and sunscreen visible, organized and easy to reach.
              </p>
            </div>
            <div className="flex flex-col gap-3 sm:flex-row">
              <Link
                to="/shop?product=MC-SUMMER-CLEAR&coupon=SUMMER30"
                className="inline-flex items-center justify-center gap-2 rounded-full bg-[#111113] px-6 py-3.5 text-[11px] font-medium text-white transition hover:bg-black"
              >
                <ShoppingBag className="h-4 w-4" />
                Shop with SUMMER30
              </Link>
              <span className="inline-flex items-center justify-center rounded-full border border-sky-200 bg-white/70 px-6 py-3.5 text-[11px] font-medium text-[#111113]">
                30% Summer Discount
              </span>
            </div>
          </div>
        </div>
      </section>

      <section className="bg-white px-6 py-14 sm:px-8 lg:px-12">
        <div className="mx-auto grid max-w-7xl grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <p className="text-[11px] font-medium uppercase text-sky-700">
              Beach cosmetic bag details
            </p>
            <h2 className="mt-3 font-serif text-3xl text-[#151517] md:text-4xl">
              Clear, fresh, and easy to love
            </h2>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:col-span-7">
            {details.map((item) => (
              <div
                key={item.label}
                className="rounded-2xl border border-slate-200 bg-[#f8fbfd] p-5"
              >
                <p className="text-[10px] font-medium uppercase text-slate-500">
                  {item.label}
                </p>
                <p className="mt-2 text-sm leading-6 text-[#22262a]">
                  {item.value}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-[#edf8ff] px-6 py-14 sm:px-8 lg:px-12">
        <div className="mx-auto max-w-7xl space-y-8">
          <div className="flex flex-col justify-between gap-5 md:flex-row md:items-end">
            <div>
              <p className="text-[11px] font-medium uppercase text-sky-700">
                Summer visuals
              </p>
              <h2 className="mt-3 font-serif text-3xl text-[#151517]">
                Four product details on the beach
              </h2>
            </div>
          </div>
          <div className="grid grid-cols-1 gap-5 md:grid-cols-4">
            {galleryImages.map((image, index) => (
              <img
                key={image}
                src={image}
                alt={`Maysa summer cosmetic bag visual ${index + 1}`}
                className="aspect-square w-full rounded-2xl object-cover"
              />
            ))}
          </div>
        </div>
      </section>

      <section className="bg-white px-6 py-14 sm:px-8 lg:px-12">
        <div className="mx-auto grid max-w-7xl grid-cols-1 gap-6 md:grid-cols-3">
          {[
            {
              icon: Droplets,
              title: "Beach friendly",
              text: "Designed for light splashes, travel counters and poolside routines.",
            },
            {
              icon: Sparkles,
              title: "Visible beauty kit",
              text: "The clear body makes daily makeup, brushes and sunscreen easy to find.",
            },
            {
              icon: ShieldCheck,
              title: "Protected essentials",
              text: "A structured handled shape keeps your summer beauty items together.",
            },
          ].map((item) => (
            <div
              key={item.title}
              className="rounded-2xl border border-slate-200 bg-[#f8fbfd] p-6"
            >
              <item.icon className="h-5 w-5 text-sky-700" />
              <h3 className="mt-5 font-serif text-xl text-[#151517]">
                {item.title}
              </h3>
              <p className="mt-3 text-sm leading-6 text-slate-600">
                {item.text}
              </p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};

export default SummerOffer;
