import React, { useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import {
  ArrowRight,
  Check,
  Compass,
  Globe2,
  Linkedin,
  Mail,
  MapPin,
  PenTool,
  Sparkles,
  Target,
  Users,
} from "lucide-react";

const values = [
  [
    "Originality",
    "We build every collection from an original creative direction developed for the Maysa Cosmetic brand.",
  ],
  [
    "Quality",
    "Materials, structure, finishes, and production details are evaluated against a premium product standard.",
  ],
  [
    "Function",
    "Elegant forms are engineered around organization, travel, protection, and everyday ease.",
  ],
  [
    "Integrity",
    "We communicate clearly about our role as a design company and our collaboration with manufacturing partners.",
  ],
  [
    "Progress",
    "We design for changing lifestyles, new markets, and a long-term international brand future.",
  ],
];

const About: React.FC = () => {
  const location = useLocation();

  useEffect(() => {
    if (!location.hash) return;
    window.requestAnimationFrame(() => {
      document
        .getElementById(location.hash.slice(1))
        ?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  }, [location.hash]);

  return (
    <div className="min-h-screen overflow-hidden bg-[#0b0b0c] text-white">
      <section className="relative min-h-[78vh] border-b border-white/10 px-6 py-24 md:py-32">
        <img
          src="/assets/products/royal-heritage-vanity-lifestyle.png"
          alt="Maysa Cosmetic exclusive vanity case design"
          className="absolute inset-0 h-full w-full object-cover opacity-35"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-black via-black/85 to-black/20" />
        <div className="relative mx-auto flex min-h-[55vh] max-w-7xl items-end">
          <div className="max-w-4xl space-y-7">
            <p className="text-xs font-medium uppercase tracking-[0.32em] text-white/60">
              About Maysa Cosmetic
            </p>
            <h1 className="font-serif text-5xl leading-[0.98] md:text-7xl lg:text-8xl">
              Designed with purpose.
              <br />
              Created for modern life.
            </h1>
            <p className="max-w-2xl text-base leading-relaxed text-white/70 md:text-lg">
              Maysa Cosmetic is an international design-led lifestyle brand
              specializing exclusively in premium cosmetic bags, vanity cases,
              travel cosmetic cases, and beauty organizers.
            </p>
          </div>
        </div>
      </section>

      <section id="our-story" className="scroll-mt-28 px-6 py-24 md:py-32">
        <div className="mx-auto grid max-w-7xl gap-14 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <p className="text-xs uppercase tracking-[0.28em] text-white/45">
              01 — Our Story
            </p>
          </div>
          <div className="space-y-8 lg:col-span-8">
            <h2 className="max-w-4xl font-serif text-4xl leading-tight md:text-6xl">
              A specialist brand reshaping how beauty essentials are carried and
              organized.
            </h2>
            <div className="grid gap-6 text-sm leading-7 text-white/60 md:grid-cols-2">
              <p>
                Maysa Cosmetic began with a focused idea: cosmetic storage
                should feel as considered as the products it holds. Our internal
                creative team develops exclusive concepts that unite fashion-led
                aesthetics with practical organization.
              </p>
              <p>
                We are not a cosmetics manufacturer or a generic reseller. We
                are a design company. Our proprietary designs are brought to
                life in collaboration with experienced OEM and ODM manufacturing
                partners under the Maysa Cosmetic brand.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section
        id="mission-vision"
        className="scroll-mt-28 border-y border-white/10 bg-[#eee9e2] px-6 py-24 text-[#171717]"
      >
        <div className="mx-auto grid max-w-7xl gap-px overflow-hidden rounded-[30px] bg-black/10 md:grid-cols-2">
          <article className="bg-[#eee9e2] p-8 md:p-14">
            <Target className="mb-12 h-7 w-7" />
            <p className="mb-4 text-xs uppercase tracking-[0.26em] text-black/45">
              Our Mission
            </p>
            <h2 className="font-serif text-4xl">
              To redefine beauty organization.
            </h2>
            <p className="mt-6 max-w-lg leading-7 text-black/60">
              We create premium cosmetic bags that make storing, carrying, and
              organizing beauty products more elegant, intuitive, and enduring.
            </p>
          </article>
          <article className="bg-[#eee9e2] p-8 md:p-14">
            <Compass className="mb-12 h-7 w-7" />
            <p className="mb-4 text-xs uppercase tracking-[0.26em] text-black/45">
              Our Vision
            </p>
            <h2 className="font-serif text-4xl">
              A globally recognized design house.
            </h2>
            <p className="mt-6 max-w-lg leading-7 text-black/60">
              Our vision is to make Maysa Cosmetic a trusted international name
              for original, functional, and fashion-forward beauty accessories.
            </p>
          </article>
        </div>
      </section>

      <section className="px-6 py-24 md:py-32">
        <div className="mx-auto max-w-7xl">
          <div className="mb-14 grid gap-8 lg:grid-cols-2">
            <div>
              <p className="mb-5 text-xs uppercase tracking-[0.28em] text-white/45">
                Why Maysa Cosmetic
              </p>
              <h2 className="font-serif text-4xl md:text-6xl">
                Distinct by design.
              </h2>
            </div>
            <p className="self-end text-base leading-7 text-white/60">
              We combine European minimal sensibility, luxury materials,
              thoughtful compartments, and travel-friendly construction in
              products designed for long-term use.
            </p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              "Exclusive in-house concepts",
              "Premium material direction",
              "Functional organization",
              "International market focus",
            ].map((item) => (
              <div
                key={item}
                className="flex min-h-40 flex-col justify-between rounded-[24px] border border-white/10 bg-white/[0.03] p-6"
              >
                <Check className="h-5 w-5" />
                <p className="font-serif text-xl">{item}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="manufacturing" className="scroll-mt-28 px-6 pb-24 md:pb-32">
        <div className="mx-auto grid max-w-7xl overflow-hidden rounded-[36px] border border-white/10 bg-[#111113] lg:grid-cols-2">
          <div className="p-8 md:p-14">
            <PenTool className="mb-12 h-7 w-7" />
            <p className="mb-5 text-xs uppercase tracking-[0.28em] text-white/45">
              Exclusive Design Philosophy
            </p>
            <h2 className="font-serif text-4xl md:text-5xl">
              Our ideas. Our identity.
            </h2>
            <p className="mt-6 leading-7 text-white/60">
              Every product begins with our internal creative team. We define
              the silhouette, organization, material story, color direction, and
              branded details to create a recognizable Maysa Cosmetic design
              language.
            </p>
          </div>
          <div className="border-t border-white/10 p-8 md:p-14 lg:border-l lg:border-t-0">
            <Sparkles className="mb-12 h-7 w-7" />
            <p className="mb-5 text-xs uppercase tracking-[0.28em] text-white/45">
              Manufacturing
            </p>
            <h2 className="font-serif text-4xl md:text-5xl">
              Specialist production collaboration.
            </h2>
            <p className="mt-6 leading-7 text-white/60">
              We collaborate with selected OEM and ODM manufacturers to produce
              our proprietary designs. This model combines Maysa’s creative
              ownership with specialist production capabilities and disciplined
              quality expectations.
            </p>
          </div>
        </div>
      </section>

      <section className="border-y border-white/10 px-6 py-24 md:py-32">
        <div className="mx-auto grid max-w-7xl items-center gap-14 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <Globe2 className="mb-10 h-8 w-8" />
            <p className="mb-5 text-xs uppercase tracking-[0.28em] text-white/45">
              European Expansion
            </p>
            <h2 className="font-serif text-4xl leading-tight md:text-6xl">
              Building an international brand from the United Kingdom outward.
            </h2>
          </div>
          <div className="space-y-5 text-sm leading-7 text-white/60 lg:col-span-5">
            <p>
              Our growth strategy connects the United Kingdom and Spain with
              wider European Union markets, the Middle East, and North America.
            </p>
            <p>
              We are developing long-term retail, distribution, and creative
              relationships that respect the distinct character of every market
              while protecting one coherent global identity.
            </p>
          </div>
        </div>
      </section>

      <section id="partnership" className="scroll-mt-28 px-6 py-24 md:py-32">
        <div className="mx-auto max-w-7xl">
          <div className="grid gap-12 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <Users className="mb-10 h-8 w-8" />
              <p className="mb-5 text-xs uppercase tracking-[0.28em] text-white/45">
                Business Partnership
              </p>
              <h2 className="font-serif text-4xl md:text-6xl">
                Grow with Maysa.
              </h2>
            </div>
            <div className="space-y-7 lg:col-span-7">
              <p className="max-w-2xl text-lg leading-8 text-white/65">
                We welcome conversations with aligned distributors, premium
                retailers, travel and beauty specialists, and strategic partners
                who share our belief in differentiated design.
              </p>
              <a
                href="mailto:Info@Maysacosmetic.com?subject=Maysa%20Cosmetic%20Business%20Partnership"
                className="inline-flex items-center gap-4 rounded-full bg-white px-7 py-4 text-xs font-medium text-black"
              >
                Start a Conversation <ArrowRight className="h-4 w-4" />
              </a>
            </div>
          </div>
        </div>
      </section>

      <section className="bg-[#eee9e2] px-6 py-24 text-[#171717] md:py-32">
        <div className="mx-auto max-w-7xl">
          <p className="mb-5 text-xs uppercase tracking-[0.28em] text-black/45">
            Company Values
          </p>
          <h2 className="mb-14 font-serif text-4xl md:text-6xl">
            The principles behind every decision.
          </h2>
          <div className="divide-y divide-black/10 border-y border-black/10">
            {values.map(([title, body], index) => (
              <article
                key={title}
                className="grid gap-4 py-7 md:grid-cols-12 md:items-center"
              >
                <span className="text-xs text-black/35 md:col-span-1">
                  0{index + 1}
                </span>
                <h3 className="font-serif text-2xl md:col-span-3">{title}</h3>
                <p className="max-w-2xl text-sm leading-6 text-black/55 md:col-span-8">
                  {body}
                </p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="relative overflow-hidden border-b border-white/10 px-6 py-24 md:py-32">
        <div className="pointer-events-none absolute -right-40 top-1/2 h-[34rem] w-[34rem] -translate-y-1/2 rounded-full border border-white/[0.06]" />
        <div className="pointer-events-none absolute -right-20 top-1/2 h-[22rem] w-[22rem] -translate-y-1/2 rounded-full border border-white/[0.06]" />
        <div className="mx-auto max-w-7xl">
          <div className="mb-14 max-w-3xl">
            <p className="mb-5 text-xs uppercase tracking-[0.28em] text-white/45">
              Leadership
            </p>
            <h2 className="font-serif text-5xl md:text-7xl">
              Meet Our Founders
            </h2>
          </div>

          <article className="grid overflow-hidden rounded-[36px] border border-white/10 bg-[#111113] shadow-2xl shadow-black/30 lg:grid-cols-12">
            <div className="relative min-h-[34rem] overflow-hidden bg-gradient-to-br from-[#27231f] via-[#171717] to-black lg:col-span-5">
              <div className="absolute inset-0 opacity-40 [background-image:radial-gradient(circle_at_30%_20%,rgba(255,255,255,0.18),transparent_34%)]" />
              <div className="absolute inset-8 rounded-t-full border border-white/10" />
              <div className="relative flex h-full min-h-[34rem] flex-col items-center justify-center p-10 text-center animate-in fade-in zoom-in-95 duration-700">
                <div className="flex h-44 w-44 items-center justify-center rounded-full border border-white/20 bg-white/[0.06] font-serif text-6xl text-white shadow-2xl backdrop-blur-sm">
                  AT
                </div>
                <p className="mt-8 text-xs uppercase tracking-[0.3em] text-white/45">
                  Co-Founder · Technology · Growth
                </p>
              </div>
            </div>

            <div className="p-8 md:p-14 lg:col-span-7 lg:p-16">
              <div className="animate-in fade-in slide-in-from-bottom-4 duration-700">
                <h3 className="font-serif text-4xl md:text-5xl">
                  Amir Taraghi
                </h3>
                <p className="mt-3 text-sm leading-6 text-white/55">
                  Co-Founder, Chief Marketing Officer (CMO) &amp; Lead Software
                  Developer
                </p>

                <div className="mt-9 space-y-5 text-sm leading-7 text-white/65">
                  <p>
                    Amir Taraghi is the Co-Founder, Chief Marketing Officer, and
                    Lead Software Developer at Maysa Cosmetic.
                  </p>
                  <p>
                    He leads the company&apos;s digital strategy, software
                    development, brand positioning, e-commerce infrastructure,
                    and international business growth.
                  </p>
                  <p>
                    With expertise in software engineering, digital marketing,
                    branding, UI/UX design, automation, and AI-powered business
                    solutions, Amir is responsible for transforming innovative
                    ideas into scalable digital experiences.
                  </p>
                  <p>
                    His vision is to build Maysa Cosmetic into a globally
                    recognized premium cosmetic bag brand by combining exclusive
                    design, cutting-edge technology, and strategic international
                    partnerships.
                  </p>
                </div>

                <div className="mt-10 border-t border-white/10 pt-8">
                  <p className="mb-5 text-xs uppercase tracking-[0.25em] text-white/40">
                    Areas of Expertise
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {[
                      "Software Development",
                      "Digital Marketing",
                      "Brand Strategy",
                      "Business Development",
                      "AI & Automation",
                      "E-commerce",
                      "UI/UX Design",
                      "SEO Optimization",
                      "International Expansion",
                    ].map((expertise) => (
                      <span
                        key={expertise}
                        className="rounded-full border border-white/10 bg-white/[0.04] px-4 py-2 text-xs text-white/65 transition duration-300 hover:border-white/25 hover:bg-white/[0.08] hover:text-white"
                      >
                        {expertise}
                      </span>
                    ))}
                  </div>
                </div>

                <a
                  href="https://linkedin.com/in/amir-taraghi-a9632a7a/"
                  target="_blank"
                  rel="noreferrer"
                  className="mt-10 inline-flex items-center gap-3 rounded-full bg-white px-7 py-4 text-xs font-medium text-black transition duration-300 hover:-translate-y-0.5 hover:bg-[#e8e3dc] hover:shadow-xl"
                >
                  <Linkedin className="h-4 w-4" />
                  Connect on LinkedIn
                </a>
              </div>
            </div>
          </article>

          <article className="mt-8 grid overflow-hidden rounded-[36px] border border-white/10 bg-[#111113] shadow-2xl shadow-black/30 lg:grid-cols-12">
            <div className="p-8 md:p-14 lg:col-span-7 lg:p-16">
              <div className="animate-in fade-in slide-in-from-bottom-4 duration-700">
                <h3 className="font-serif text-4xl md:text-5xl">
                  Mahya Ahmadi
                </h3>
                <p className="mt-3 text-sm leading-6 text-white/55">
                  Founder, Managing Director, Head of Networking &amp; European
                  Market Research
                </p>

                <div className="mt-9 space-y-5 text-sm leading-7 text-white/65">
                  <p>
                    Mahya Ahmadi is the Founder and Managing Director of Maysa
                    Cosmetic, leading the company&apos;s strategic direction,
                    international relationships, and long-term brand
                    development.
                  </p>
                  <p>
                    As Head of Networking, she builds and develops relationships
                    with business partners, manufacturers, distributors,
                    retailers, and industry professionals across the United
                    Kingdom and Europe.
                  </p>
                  <p>
                    Her research focuses on evolving customer needs, modern
                    lifestyle expectations, buying behaviour, and emerging
                    beauty-accessory market opportunities in the UK and European
                    markets.
                  </p>
                  <p>
                    By translating market insight into product and business
                    direction, Mahya helps ensure that Maysa Cosmetic&apos;s
                    exclusive designs remain relevant, functional, and aligned
                    with the expectations of an international premium customer.
                  </p>
                </div>

                <div className="mt-10 border-t border-white/10 pt-8">
                  <p className="mb-5 text-xs uppercase tracking-[0.25em] text-white/40">
                    Areas of Expertise
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {[
                      "Executive Leadership",
                      "Business Networking",
                      "Customer Needs Research",
                      "UK Market Research",
                      "European Market Research",
                      "Strategic Partnerships",
                      "Consumer Behaviour",
                      "Brand Development",
                      "International Growth",
                    ].map((expertise) => (
                      <span
                        key={expertise}
                        className="rounded-full border border-white/10 bg-white/[0.04] px-4 py-2 text-xs text-white/65 transition duration-300 hover:border-white/25 hover:bg-white/[0.08] hover:text-white"
                      >
                        {expertise}
                      </span>
                    ))}
                  </div>
                </div>

                <a
                  href="https://www.linkedin.com/in/mahya-ahmadi-395776215/"
                  target="_blank"
                  rel="noreferrer"
                  className="mt-10 inline-flex items-center gap-3 rounded-full bg-white px-7 py-4 text-xs font-medium text-black transition duration-300 hover:-translate-y-0.5 hover:bg-[#e8e3dc] hover:shadow-xl"
                >
                  <Linkedin className="h-4 w-4" />
                  Connect on LinkedIn
                </a>
              </div>
            </div>

            <div className="relative min-h-[34rem] overflow-hidden bg-gradient-to-br from-[#27231f] via-[#171717] to-black lg:col-span-5">
              <img
                src="https://media.licdn.com/dms/image/v2/D4D03AQETBVzugcBtXw/profile-displayphoto-shrink_400_400/profile-displayphoto-shrink_400_400/0/1694263102753?e=1785369600&v=beta&t=sDI_iQzAyt6WODS1e6FQmhahmrifzYqM_SH-S6Ykmks"
                alt="Mahya Ahmadi, Founder and Managing Director of Maysa Cosmetic"
                className="absolute inset-0 h-full w-full object-cover object-center grayscale-[20%] transition duration-700 hover:scale-[1.02] hover:grayscale-0"
                referrerPolicy="no-referrer"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-black/10" />
              <div className="absolute inset-x-0 bottom-0 p-8 md:p-10">
                <p className="text-xs uppercase tracking-[0.3em] text-white/65">
                  Founder · Leadership · Market Insight
                </p>
              </div>
            </div>
          </article>
        </div>
      </section>

      <section className="px-6 py-24 md:py-32">
        <div className="mx-auto grid max-w-7xl gap-14 lg:grid-cols-2">
          <article>
            <p className="mb-5 text-xs uppercase tracking-[0.28em] text-white/45">
              Leadership
            </p>
            <h2 className="font-serif text-4xl md:text-5xl">
              Creative direction with long-term intent.
            </h2>
            <p className="mt-7 max-w-xl leading-7 text-white/60">
              Led by Mahya Ahmadi, Maysa Cosmetic brings together creative
              ambition, disciplined brand development, and an international
              outlook. Leadership remains closely involved in design direction,
              partnerships, and the customer experience.
            </p>
            <a
              href="https://www.linkedin.com/in/mahya-ahmadi-395776215/"
              target="_blank"
              rel="noreferrer"
              className="mt-8 inline-flex items-center gap-3 text-sm text-white"
            >
              <Linkedin className="h-4 w-4" /> View Leadership Profile
            </a>
          </article>
          <article>
            <p className="mb-5 text-xs uppercase tracking-[0.28em] text-white/45">
              Future Goals
            </p>
            <h2 className="font-serif text-4xl md:text-5xl">
              Designed for the next chapter.
            </h2>
            <p className="mt-7 max-w-xl leading-7 text-white/60">
              Our goals include expanding signature collections, strengthening
              responsible material choices, entering new international retail
              channels, and becoming the reference point for contemporary
              premium cosmetic bag design.
            </p>
          </article>
        </div>
      </section>

      <section
        id="careers"
        className="scroll-mt-28 border-y border-white/10 bg-white/[0.03] px-6 py-20"
      >
        <div className="mx-auto flex max-w-7xl flex-col justify-between gap-8 md:flex-row md:items-center">
          <div>
            <p className="mb-3 text-xs uppercase tracking-[0.28em] text-white/45">
              Careers
            </p>
            <h2 className="font-serif text-3xl md:text-4xl">
              Help shape the future of beauty organization.
            </h2>
          </div>
          <a
            href="mailto:Info@Maysacosmetic.com?subject=Careers%20at%20Maysa%20Cosmetic"
            className="inline-flex items-center gap-3 text-sm"
          >
            Introduce Yourself <ArrowRight className="h-4 w-4" />
          </a>
        </div>
      </section>

      <section id="contact" className="scroll-mt-28 px-6 py-24 md:py-32">
        <div className="mx-auto grid max-w-7xl gap-12 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <p className="mb-5 text-xs uppercase tracking-[0.28em] text-white/45">
              Contact
            </p>
            <h2 className="font-serif text-5xl md:text-7xl">
              Let’s begin a conversation.
            </h2>
          </div>
          <div className="space-y-7 lg:col-span-6">
            <a
              href="mailto:Info@Maysacosmetic.com"
              className="flex items-center gap-4 border-b border-white/10 pb-6 text-lg"
            >
              <Mail className="h-5 w-5" /> Info@Maysacosmetic.com
            </a>
            <div className="flex items-start gap-4 border-b border-white/10 pb-6 text-white/65">
              <MapPin className="mt-1 h-5 w-5 shrink-0" />
              <p>
                86–90 Paul Street, London, England, EC2A 4NE
                <br />
                Maysa Cosmetic Ltd · Company No. 16595155
              </p>
            </div>
            <Link
              to="/shop"
              className="inline-flex items-center gap-4 rounded-full border border-white/20 px-7 py-4 text-xs"
            >
              Explore Our Products <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
};

export default About;
