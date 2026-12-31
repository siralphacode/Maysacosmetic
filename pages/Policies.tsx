import React, { useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  ShieldCheck,
  HelpCircle,
  RotateCcw,
  Scale,
  Globe,
  CheckCircle2,
  AlertTriangle,
  Sparkles,
  FileText,
  Lock,
  Truck,
  Heart,
  Calendar,
  Layers,
  ArrowRight,
} from "lucide-react";
import { Link } from "react-router-dom";

const Policies: React.FC = () => {
  const isFarsi = false;
  const [activeTab, setActiveTab] = useState<"terms" | "refunds">(
    window.location.pathname === "/return-policy" ? "refunds" : "terms",
  );

  // Interactive Checklist states for Refund eligibility
  const [sealIntact, setSealIntact] = useState<boolean>(false);
  const [withinDays, setWithinDays] = useState<boolean>(false);
  const [unused, setUnused] = useState<boolean>(false);
  const [hasReceipt, setHasReceipt] = useState<boolean>(false);

  const isEligibleForReturn = sealIntact && withinDays && unused && hasReceipt;

  return (
    <div
      className="bg-[#0B0B0C] text-white min-h-screen relative overflow-hidden"
      id="policies-root"
    >
      {/* Glow backgrounds */}
      <div className="absolute top-12 left-1/4 w-[500px] h-[500px] bg-white/[0.01] rounded-full blur-[130px] pointer-events-none" />
      <div className="absolute bottom-20 right-1/4 w-[600px] h-[600px] bg-amber-500/[0.01] rounded-full blur-[160px] pointer-events-none" />

      {/* Hero Header */}
      <div className="border-b border-white/5 py-16 bg-black/40 backdrop-blur-md relative z-10 animate-in fade-in duration-600">
        <div className="container mx-auto px-6 max-w-7xl flex flex-col md:flex-row justify-between items-center gap-6">
          <div className="space-y-3 text-center md:text-left">
            <div className="flex items-center justify-center md:justify-start gap-2 text-amber-500">
              <ShieldCheck className="w-4 h-4 animate-pulse" />
              <span className="text-[10px] tracking-[0.4em] font-extrabold uppercase block">
                {isFarsi ? "" : "Maysa Legal Sourcing & Client Covenant"}
              </span>
            </div>
            <h1 className="text-3xl md:text-5xl font-black tracking-tight uppercase font-serif">
              {isFarsi ? "" : "Terms & Return Policies"}
            </h1>
            <p className="text-xs text-muted max-w-xl mx-auto md:mx-0 leading-relaxed">
              {isFarsi
                ? ""
                : "Official regulations regarding secure checking, hygiene compliance, and express return protocols."}
            </p>
          </div>
        </div>
      </div>

      <div className="container mx-auto px-6 py-12 max-w-7xl relative z-10 space-y-16">
        {/* Tab switch control */}
        <div className="flex justify-center">
          <div className="bg-[#101012] p-1.5 rounded-full border border-white/5 flex gap-1 shadow-lg">
            <button
              onClick={() => setActiveTab("terms")}
              className={`px-8 py-3 rounded-full text-xs font-black uppercase tracking-wider transition-all flex items-center gap-2 ${
                activeTab === "terms"
                  ? "bg-white text-black font-extrabold shadow-md"
                  : "text-slate-400 hover:text-white hover:bg-white/5"
              }`}
            >
              <Scale className="w-3.5 h-3.5" />
              {isFarsi ? "" : "Terms & Conditions"}
            </button>
            <button
              onClick={() => setActiveTab("refunds")}
              className={`px-8 py-3 rounded-full text-xs font-black uppercase tracking-wider transition-all flex items-center gap-2 ${
                activeTab === "refunds"
                  ? "bg-white text-black font-extrabold shadow-md"
                  : "text-slate-400 hover:text-white hover:bg-white/5"
              }`}
            >
              <RotateCcw className="w-3.5 h-3.5" />
              {isFarsi ? "" : "Refund & Returns"}
            </button>
          </div>
        </div>

        {/* Content Panel according to Active Tab */}
        <AnimatePresence mode="wait">
          {activeTab === "terms" ? (
            /* ====================================================================== */
            /* =================== TERMS & CONDITIONS SUB-VIEW ===================== */
            /* ====================================================================== */
            <motion.div
              key="terms-view"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.4 }}
              className="grid grid-cols-1 lg:grid-cols-12 gap-12"
            >
              {/* Left block / Detailed sections */}
              <div className="lg:col-span-8 space-y-8">
                {/* 1. Sourcing and Identity */}
                <div className="bg-white/[0.01] border border-white/5 p-8 rounded-[32px] space-y-4">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-amber-500/10 text-amber-500 rounded-xl flex items-center justify-center font-bold">
                      1
                    </div>
                    <h3 className="text-md font-black uppercase text-white tracking-wider font-serif">
                      {isFarsi ? "" : "1. Sourcing & Legal Trademark"}
                    </h3>
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed font-serif justify-text">
                    {isFarsi ? (
                      <>
                        ШЁШ±Щ†ШЇ ШўЩ†Щ„Ш§ЫЊЩ†{" "}
                        <strong>Щ…Ш§ЫЊШіШ§ (MAYSA COSMETIC LTD)</strong> ШЁЩ‡
                        Ш№Щ†Щ€Ш§Щ† Ш·Ш±Ш§Ш­ Щ€ ШЄЩ€Щ„ЫЊШЇЪ©Щ†Щ†ШЇЩ‡ ШЄШ±Ш§ШІ
                        Ш§Щ€Щ„ Ъ©ЫЊЩЃвЂЊЩ‡Ш§ЫЊ Щ„Щ€Ъ©Ші ШўШ±Ш§ЫЊШґЫЊ
                        ШЇШіШЄвЂЊШЇЩ€ШІ Ш«ШЁШЄ ЪЇШ±ШЇЫЊШЇЩ‡ Ш§ШіШЄ. Ъ©Щ„ЫЊЩ‡
                        Щ†Щ‚Щ€Шґ ШЄШІШ¦ЫЊЩ†ЫЊШЊ Щ…ЫЊЩ†ЫЊШ§ШЄЩ€Ш±Щ‡Ш§ЫЊ
                        ЪШ§Ъ©Ш§Ш±ШЇШЊ Щ€ ШЇЩ€Ш®ШЄвЂЊЩ‡Ш§ЫЊ ШІШ±ЫЊЩ† ШЁЪ©Ш§Ш±
                        ЪЇШ±ЩЃШЄЩ‡ ШґШЇЩ‡ ШЄШ­ШЄ Щ…Щ€Ш§ШІЫЊЩ† Ъ©ЩѕЫЊвЂЊШ±Ш§ЫЊШЄ
                        ШЁЫЊЩ†вЂЊШ§Щ„Щ…Щ„Щ„ЫЊ Щ…Ш­ЩЃЩ€Шё Щ…ЫЊвЂЊШЁШ§ШґЩ†ШЇ Щ€
                        Щ‡Ш±ЪЇЩ€Щ†Щ‡ ШЁШ§ШІЩ†ШґШ± ШЁШЇЩ€Щ† Щ…Ш¬Щ€ШІ ЩѕЫЊЪЇШ±ШЇ
                        Щ…Щ‚ШЄШ¶ЫЊ ШЇШ§Ш±ШЇ.
                      </>
                    ) : (
                      <>
                        This online portal operates under the trademark of{" "}
                        <strong>MAYSA COSMETIC LTD</strong>. All bespoke velvet
                        textures and tapestry monogram patterns displayed are
                        exclusive property. Unauthorized replica distributions
                        are prohibited under international trade regulations.
                      </>
                    )}
                  </p>
                </div>

                {/* 2. Sourcing Legitimacy & Ages */}
                <div className="bg-white/[0.01] border border-white/5 p-8 rounded-[32px] space-y-4">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-amber-500/10 text-amber-500 rounded-xl flex items-center justify-center font-bold">
                      2
                    </div>
                    <h3 className="text-md font-black uppercase text-white tracking-wider font-serif">
                      {isFarsi ? "" : "2. Age Authorization & Terms of Use"}
                    </h3>
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed font-serif justify-text">
                    {isFarsi ? (
                      <>
                        ШЁШ§ ШЇШіШЄШ±ШіЫЊ Щ€ ЪЇШґШЄвЂЊЩ€ЪЇШ°Ш§Ш± ЫЊШ§
                        ШіЩЃШ§Ш±ШґвЂЊШЇЩ‡ЫЊ Ш§ШІ ЪЇШ§Щ„Ш±ЫЊ Щ…Ш§ЫЊШіШ§ШЊ ШґЩ…Ш§
                        ШЄШЈЫЊЫЊШЇ Щ…ЫЊвЂЊЩЃШ±Щ…Ш§ЫЊЫЊШЇ Ъ©Щ‡ ШіЩ† Щ‚Ш§Щ†Щ€Щ†ЫЊ
                        Ы±Ыё ШіШ§Щ„ ШЄЩ…Ш§Щ… Ш±Ш§ ШЇШ§Ш±Ш§ ШЁЩ€ШЇЩ‡ ЫЊШ§ ШЄШ­ШЄ
                        Щ†ШёШ§Ш±ШЄ Щ…ШіШЄЩ‚ЫЊЩ… ШіШ±ЩѕШ±ШіШЄ Щ‚Ш§Щ†Щ€Щ†ЫЊ Ш®Щ€ШЇ
                        Ш§Щ‚ШЇШ§Щ… ШЁЩ‡ ШЄШµЩ…ЫЊЩ…вЂЊЪЇЫЊШ±ЫЊ Щ…Щ‚ШЄШ¶ЫЊ
                        ШЁШ±Ш§ЫЊ Ш®Ш±ЫЊШЇЩ‡Ш§ЫЊ Ш·Щ„Ш§ЫЊЫЊ Щ…ЫЊвЂЊЩ†Щ…Ш§ЫЊЫЊШЇ.
                      </>
                    ) : (
                      <>
                        By accessing this workspace or acquiring vanity
                        containers, you warrant that you are of full legal age
                        (18 or older) or accessing the platform under the active
                        guidance of legal guardianship.
                      </>
                    )}
                  </p>
                </div>

                {/* 3. Materials Availability */}
                <div className="bg-white/[0.01] border border-white/5 p-8 rounded-[32px] space-y-4">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-amber-500/10 text-amber-500 rounded-xl flex items-center justify-center font-bold">
                      3
                    </div>
                    <h3 className="text-md font-black uppercase text-white tracking-wider font-serif">
                      {isFarsi ? "" : "3. Fiber Scarcity & Limited Editions"}
                    </h3>
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed font-serif justify-text">
                    {isFarsi ? (
                      <>
                        ШЁШ§ ШЄЩ€Ш¬Щ‡ ШЁЩ‡ Ш§ЫЊЩ†Ъ©Щ‡ Ш§Щ„ЫЊШ§ЩЃ Щ…Щ€Ш±ШЇ
                        Ш§ШіШЄЩЃШ§ШЇЩ‡ ШЇШ± Ъ©ЫЊЩЃвЂЊЩ‡Ш§ЫЊ Щ…Щ…ШЄШ§ШІ
                        Щ…Ш®Щ…Щ„ЫЊ ШіЩ€Ш¦ЫЊШіЫЊ Щ€ ШІШ±ШґЪ©ЫЊ Щ…Ш§ЫЊШіШ§ Ш§ШІ
                        ШіШ±ЫЊ ШЇШ±Ш§ЩѕвЂЊЩ‡Ш§ЫЊ Щ„ЫЊЩ…ЫЊШЄШЇ ЩЃШµЩ„ЫЊ
                        Щ‡ШіШЄЩ†ШЇШЊ Щ…Ш§ЫЊШіШ§ Ш§ЫЊЩ† Ш­Щ‚ Ш±Ш§ ШЁШ±Ш§ЫЊ Ш®Щ€ШЇ
                        Щ…Ш­ЩЃЩ€Шё Щ…ЫЊвЂЊШЇШ§Ш±ШЇ Ъ©Щ‡ ШЇШ± ШµЩ€Ш±ШЄ Ш§ШЄЩ…Ш§Щ…
                        Щ…Щ€Ш¬Щ€ШЇЫЊ ЩѕШ§Ш±Ъ†Щ‡ ШЇШ± ШўШЄЩ„ЫЊЩ‡вЂЊЩ‡Ш§ЫЊ
                        ШЇЩ€Ш®ШЄ Ш§Щ†ЪЇЩ„ШіШЄШ§Щ†ШЊ ШіЩЃШ§Ш±ШґШ§ШЄ Ш±Ш§
                        ШЄШ№ШЇЫЊЩ„ Щ†Щ…Щ€ШЇЩ‡ ЫЊШ§ Щ…Ш§ШЁЩ‡вЂЊШ§Щ„ШЄЩЃШ§Щ€ШЄ
                        ШўЩ† Ш±Ш§ Щ…ШіШЄЩ‚ЫЊЩ…Ш§Щ‹ Ш№Щ€ШЇШЄ ШЇЩ‡ШЇ.
                      </>
                    ) : (
                      <>
                        Because our double-sided plush cotton velvet is
                        hand-procured in highly limited seasonal drops, we
                        reserve the full right to reject or modify bulk
                        inquiries if specific design textiles are exhausted
                        inside production.
                      </>
                    )}
                  </p>
                </div>

                {/* 4. Pricing & Encrypted gate */}
                <div className="bg-white/[0.01] border border-white/5 p-8 rounded-[32px] space-y-4">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-amber-500/10 text-amber-500 rounded-xl flex items-center justify-center font-bold">
                      4
                    </div>
                    <h3 className="text-md font-black uppercase text-white tracking-wider font-serif">
                      {isFarsi ? "" : "4. Certified Encrypted Gateway Settle"}
                    </h3>
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed font-serif justify-text">
                    {isFarsi ? (
                      <>
                        Ъ©Щ„ЫЊЩ‡ Щ…ШЁШ§Щ„Шє Щ†Щ…Ш§ЫЊШґ ШЇШ§ШЇЩ‡ ШґШЇЩ‡
                        Щ†Щ‡Ш§ЫЊЫЊ ШЁЩ€ШЇЩ‡ Щ€ Щ…ЫЊШ§ШіШ§ Щ‡ЫЊЪ†вЂЊЪЇЩ€Щ†Щ‡
                        ШЇШ§ШЇЩ‡ Щ…Ш§Щ„ЫЊ Щ…Ш±ШЁЩ€Ш· ШЁЩ‡ Ъ©Ш§Ш±ШЄ
                        Ъ©Щ„Ш§ЫЊЩ†ШЄвЂЊЩ‡Ш§ Ш±Ш§ Ш°Ш®ЫЊШ±Щ‡ Щ†Щ…ЫЊвЂЊЪ©Щ†ШЇ.
                        ШЄШ±Ш§Ъ©Щ†ШґвЂЊЩ‡Ш§ Ш§ШІ Ш·Ш±ЫЊЩ‚ ШЇШ±ЪЇШ§Щ‡вЂЊЩ‡Ш§ЫЊ
                        ШЁЫЊЩ†вЂЊШ§Щ„Щ…Щ„Щ„ЫЊ Ш§Щ…Щ† PayPalШЊ Ш§ШіШЄШ±Ш§ЫЊЩѕ
                        ЫЊШ§ Щ…Ш±Ш§Ш¬Ш№ Щ…Ш±ШЄШЁШ· ЩѕШ±ШЇШ§ШІШґ ЪЇШґШЄЩ‡ Щ€
                        ШЄШ§ШЁШ№ Ш№Щ€ШЇШЄ ШЁЫЊЩ…Щ‡вЂЊШґШЇЩ‡ ЪЇЩ…Ш±Ъ©ЫЊ
                        Щ…ЫЊвЂЊШЁШ§ШґЩ†ШЇ.
                      </>
                    ) : (
                      <>
                        All valuations are final in the designated billing
                        currency. Financial transaction tokens and secure
                        checkouts are processed exclusively through certified
                        partners (e.g. PayPal, Stripe). Maysa never retains raw
                        payment card numbers.
                      </>
                    )}
                  </p>
                </div>
              </div>

              {/* Right Sidebar - Security summary */}
              <aside className="lg:col-span-4 space-y-8">
                {/* Security Pledge Card */}
                <div
                  className="p-8 bg-[#101012] border border-white/5 rounded-[36px] space-y-6 relative overflow-hidden"
                  id="legal-pledge-card"
                >
                  <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-amber-500 to-emerald-500" />

                  <div className="space-y-2">
                    <span className="text-[8.5px] font-mono tracking-widest text-[#7A7A80] uppercase block">
                      REGISTER_DEED // #104212
                    </span>
                    <h4 className="text-lg font-black uppercase tracking-tight font-serif text-white">
                      {isFarsi ? "" : "Maysa Client Safeguard"}
                    </h4>
                  </div>

                  <p className="text-[10px] text-slate-400 leading-relaxed font-serif">
                    {isFarsi
                      ? ""
                      : "Acceptance guarantees standard VIP logistics protection, express sorting at UK hub, and full dispute covers."}
                  </p>

                  <div className="pt-4 border-t border-white/5 space-y-3">
                    <div className="flex items-center gap-2.5 text-[9.5px] text-emerald-400 font-bold uppercase">
                      <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
                      <span>{isFarsi ? "" : "100% Genuine Materials"}</span>
                    </div>
                    <div className="flex items-center gap-2.5 text-[9.5px] text-emerald-400 font-bold uppercase">
                      <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
                      <span>
                        {isFarsi ? "" : "Absolute Medical Grade Sterile"}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Sourcing Origin */}
                <div className="p-8 bg-[#121214] border border-white/5 rounded-[32px] space-y-4">
                  <h4 className="text-[10px] font-black uppercase tracking-wider text-amber-500">
                    {isFarsi ? "" : "ARCHIVE REVISIONS"}
                  </h4>
                  <div className="space-y-3.5 text-xs text-slate-400 font-mono">
                    <div className="flex justify-between items-center border-b border-white/5 pb-2">
                      <span>{isFarsi ? "" : "Active Policy:"}</span>
                      <span className="text-white">v3.4.9 (2026)</span>
                    </div>
                    <div className="flex justify-between items-center border-b border-white/5 pb-2">
                      <span>{isFarsi ? "" : "Register Authority:"}</span>
                      <span className="text-white">London, UK</span>
                    </div>
                    <div className="flex justify-between items-center pb-1">
                      <span>{isFarsi ? "" : "Compliance Standard:"}</span>
                      <span className="text-emerald-400 font-mono text-[10px]">
                        PCI SECURE LEASE
                      </span>
                    </div>
                  </div>
                </div>
              </aside>
            </motion.div>
          ) : (
            /* ====================================================================== */
            /* ===================== REFUNDS & HEALTH PROTOCOLS ===================== */
            /* ====================================================================== */
            <motion.div
              key="refunds-view"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.4 }}
              className="space-y-12"
            >
              {/* Highlight Warning Banner */}
              <div className="p-8 md:p-12 bg-amber-500/[0.02] border border-amber-500/20 rounded-[40px] grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                <div className="lg:col-span-8 space-y-4">
                  <div className="inline-flex items-center gap-2 px-3 py-1 bg-amber-500/10 text-amber-500 rounded-full border border-amber-500/20 text-[9px] font-black uppercase tracking-widest">
                    <AlertTriangle className="w-3.5 h-3.5" />
                    Strict Hygiene Control: Bespoke Hygiene Standards
                  </div>
                  <h3 className="text-xl md:text-2xl font-black uppercase text-white tracking-tight font-serif leading-snug">
                    {isFarsi
                      ? ""
                      : "Why cosmetic pouches and beauty containers are strictly non-returnable if opened"}
                  </h3>
                  <p className="text-xs text-slate-300 leading-relaxed font-serif justify-text">
                    {isFarsi ? (
                      <>
                        ШЁШ± Ш§ШіШ§Ші{" "}
                        <strong>
                          Щ‚Щ€Ш§Щ†ЫЊЩ† ШЁЩ‡ШЇШ§ШґШЄЫЊ Ш§ШЇШ§Ш±Щ‡ ШўШ±Ш§ЫЊШґЫЊ
                          ШЁЩ‡ШЇШ§ШґШЄЫЊ ШЁШ±ЫЊШЄШ§Щ†ЫЊШ§ Щ€ Ш®Ш§Щ€Ш±Щ…ЫЊШ§Щ†Щ‡
                        </strong>
                        ШЊ Ъ©ЫЊЩЃвЂЊЩ‡Ш§ЫЊ Щ…ШіШ§ЩЃШ±ШЄЫЊ Щ€ ЩѕЩ€Ъ†вЂЊЩ‡Ш§ЫЊ
                        Щ„Щ€Ъ©Ші ШЁШ§ ШЄЩ€Ш¬Щ‡ ШЁЩ‡ ШЄЩ…Ш§Ші Щ†ШІШЇЫЊЪ© ШЁШ§
                        ШЁШ±Ш§ШґвЂЊЩ‡Ш§ШЊ ЩѕЩ€ШЇШ±Щ‡Ш§ЫЊ Щ…Ш№Щ„Щ‚ ШўШ±Ш§ЫЊШґЫЊШЊ
                        Ъ©Ш±Щ…вЂЊЩѕЩ€ШЇШ±Щ‡Ш§ Щ€ Ш§ШіЩЃЩ†Ш¬вЂЊЩ‡Ш§ЫЊ
                        Щ…Ш±Ш·Щ€ШЁШЊ ШЇШ± Ъ†Ш§Ш±ШЄ Ш§Щ‚Щ„Ш§Щ… Ъ©Ш§Щ…Щ„Ш§Щ‹
                        Ш§ШіШЄШ±ЫЊЩ„ ШЁЩ‡ШЇШ§ШґШЄЫЊ Щ‚Ш±Ш§Ш± Щ…ЫЊвЂЊЪЇЫЊШ±Щ†ШЇ.
                        ШЇШ± Щ†ШЄЫЊШ¬Щ‡ШЊ ШЁШ±Ш§ЫЊ ШµЫЊШ§Щ†ШЄ Ш§ШІ ШіЩ„Ш§Щ…ШЄ
                        Щ…ШµШ±ЩЃвЂЊЪ©Щ†Щ†ШЇЪЇШ§Щ† Ш·Щ„Ш§ЫЊЫЊ Щ…Ш§ЫЊШіШ§ШЊ
                        Щ‡Ш±ЪЇЩ€Щ†Щ‡ Ш№Щ€ШЇШЄ ЫЊШ§ ШЄШ№Щ€ЫЊШ¶ Ъ©Ш§Щ„Ш§ ШЄЩ†Щ‡Ш§
                        Щ€ ШЄЩ†Щ‡Ш§ ШЇШ± ШµЩ€Ш±ШЄ{" "}
                        <strong>
                          Ш№ШЇЩ… Щ…Ш®ШЇЩ€Шґ ШґШЇЩ† ЩѕЩ„Щ…ШЁ ЩЃЫЊШІЫЊЪ©ЫЊШЊ
                          ШЁШіШЄЩ‡вЂЊШЁЩ†ШЇЫЊ Ш·Щ„Ш§Ъ©Щ€ШЁ Щ€
                          Ш±Щ€ШЁШ§Щ†вЂЊЩ‡Ш§ЫЊ ШіЩЃШЄвЂЊЩ€ШіШ®ШЄ ШіЩ€Ш¦ЫЊШіЫЊ
                        </strong>{" "}
                        Щ…Щ‚ШЇЩ€Ш± Ш®Щ€Ш§Щ‡ШЇ ШЁЩ€ШЇ.
                      </>
                    ) : (
                      <>
                        Under strict{" "}
                        <strong>
                          cosmetics preservation regulations in Europe & Middle
                          East
                        </strong>
                        , vanity cases that contact lipsticks, contamination
                        powders, or skin brushes are categorized under strict
                        sterile items. Consequently, items are only eligible for
                        cancellation review if return occurs in its absolute
                        pristine state with security adhesive unbroken.
                      </>
                    )}
                  </p>
                </div>

                <div className="lg:col-span-4 bg-[#101012] border border-white/5 p-6 rounded-[28px] space-y-4 text-center">
                  <Lock className="w-10 h-10 text-amber-500 mx-auto animate-pulse" />
                  <div className="space-y-1">
                    <p className="text-[10.5px] font-black uppercase text-white tracking-wider">
                      {isFarsi ? "" : "Hygiene Certified Seal"}
                    </p>
                    <p className="text-[9px] text-[#7A7A80] font-mono leading-relaxed">
                      {isFarsi ? "" : "Registered No. sterile // 401B"}
                    </p>
                  </div>
                </div>
              </div>

              {/* INTERACTIVE ELIGIBILITY CHECKLIST */}
              <div
                className="bg-[#121214] border border-white/10 rounded-[44px] p-8 md:p-12 space-y-8 max-w-4xl mx-auto"
                id="return-eligibility-calculator"
              >
                <div className="text-center space-y-2">
                  <span className="text-[9px] font-black tracking-widest text-[#7A7A80] uppercase block">
                    ONLINE VIP ASSESSMENT
                  </span>
                  <h4 className="text-xl md:text-2xl font-extrabold uppercase tracking-tight text-white font-serif">
                    {isFarsi ? "" : "Interactive Returns Compliance Tool"}
                  </h4>
                  <p className="text-xs text-slate-400 max-w-xl mx-auto leading-relaxed">
                    {isFarsi
                      ? ""
                      : "Ensure all requirements are checked to generate authorized dispatch directions from support."}
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4">
                  {/* Checklist options */}
                  <div className="space-y-4">
                    <label className="flex items-start gap-4 p-5 rounded-2xl bg-white/[0.01] hover:bg-white/[0.03] border border-white/5 cursor-pointer select-none transition-all">
                      <input
                        type="checkbox"
                        checked={sealIntact}
                        onChange={(e) => setSealIntact(e.target.checked)}
                        className="w-4 h-4 rounded mt-1 accent-amber-500 cursor-pointer"
                      />
                      <div className="space-y-1">
                        <span className="text-xs font-black text-white block uppercase tracking-wide">
                          {isFarsi ? "" : "Thermic Security Seal is Untouched"}
                        </span>
                        <span className="text-[10px] text-[#7A7A80] leading-relaxed block">
                          {isFarsi
                            ? ""
                            : "The outer protective wrapper remains unbroken."}
                        </span>
                      </div>
                    </label>

                    <label className="flex items-start gap-4 p-5 rounded-2xl bg-white/[0.01] hover:bg-white/[0.03] border border-white/5 cursor-pointer select-none transition-all">
                      <input
                        type="checkbox"
                        checked={withinDays}
                        onChange={(e) => setWithinDays(e.target.checked)}
                        className="w-4 h-4 rounded mt-1 accent-amber-500 cursor-pointer"
                      />
                      <div className="space-y-1">
                        <span className="text-xs font-black text-white block uppercase tracking-wide">
                          {isFarsi ? "" : "Acquired Within 14 Calendar Days"}
                        </span>
                        <span className="text-[10px] text-[#7A7A80] leading-relaxed block">
                          {isFarsi
                            ? ""
                            : "As mandated by distance selling laws."}
                        </span>
                      </div>
                    </label>

                    <label className="flex items-start gap-4 p-5 rounded-2xl bg-white/[0.01] hover:bg-white/[0.03] border border-white/5 cursor-pointer select-none transition-all">
                      <input
                        type="checkbox"
                        checked={unused}
                        onChange={(e) => setUnused(e.target.checked)}
                        className="w-4 h-4 rounded mt-1 accent-amber-500 cursor-pointer"
                      />
                      <div className="space-y-1">
                        <span className="text-xs font-black text-white block uppercase tracking-wide">
                          {isFarsi ? "" : "Bag is Brand New & Stain-free"}
                        </span>
                        <span className="text-[10px] text-[#7A7A80] leading-relaxed block">
                          {isFarsi
                            ? ""
                            : "Absolutely no lipstick smudge, touch marks or loose hairs."}
                        </span>
                      </div>
                    </label>

                    <label className="flex items-start gap-4 p-5 rounded-2xl bg-white/[0.01] hover:bg-white/[0.03] border border-white/5 cursor-pointer select-none transition-all">
                      <input
                        type="checkbox"
                        checked={hasReceipt}
                        onChange={(e) => setHasReceipt(e.target.checked)}
                        className="w-4 h-4 rounded mt-1 accent-amber-500 cursor-pointer"
                      />
                      <div className="space-y-1">
                        <span className="text-xs font-black text-white block uppercase tracking-wide">
                          {isFarsi ? "" : "Original Invoice & Gold Box Extent"}
                        </span>
                        <span className="text-[10px] text-[#7A7A80] leading-relaxed block">
                          {isFarsi
                            ? ""
                            : "The hard stamp registered document is intact."}
                        </span>
                      </div>
                    </label>
                  </div>

                  {/* Calculated Verdict Area */}
                  <div className="bg-[#0B0B0C] border border-white/5 rounded-3xl p-8 flex flex-col justify-between space-y-6">
                    <div className="space-y-3">
                      <span className="text-[8.5px] font-mono tracking-widest text-[#7A7A80] uppercase block">
                        DECISION_ENGINE_ACTIVE
                      </span>

                      <div className="space-y-1">
                        <p className="text-xs font-black uppercase text-slate-400">
                          {isFarsi ? "" : "Eligibility Appraisal Status:"}
                        </p>
                        <p
                          className={`text-xl font-black uppercase font-serif italic ${isEligibleForReturn ? "text-emerald-400" : "text-rose-500 animate-pulse"}`}
                        >
                          {isEligibleForReturn
                            ? isFarsi
                              ? ""
                              : "Authorized for Secure Return"
                            : isFarsi
                              ? ""
                              : "Not Eligible for Sterile Exchange"}
                        </p>
                      </div>

                      <p className="text-[11px] text-slate-400 leading-relaxed font-serif">
                        {isEligibleForReturn
                          ? isFarsi
                            ? ""
                            : "All hygiene criteria met. Transmit this status sequence to Maysa Concierge to reserve the return courier slot."
                          : isFarsi
                            ? ""
                            : "Ensure every single safeguard checkbox remains checked. Failure to satisfy medical grade standard invalidates cancellation rights."}
                      </p>
                    </div>

                    {isEligibleForReturn && (
                      <Link
                        to="/portal"
                        className="bg-emerald-500 text-black py-4 rounded-xl text-center text-[10px] font-black uppercase tracking-widest font-mono hover:bg-emerald-400 transition-colors flex items-center justify-center gap-2"
                      >
                        {isFarsi ? "" : "Request Secure Dispatch Ticket"}
                        <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                    )}
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};

export default Policies;
