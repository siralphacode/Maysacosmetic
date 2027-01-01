import React, { createContext, useContext, useEffect, useState } from "react";
import { api } from "../lib/api";
import { surface } from "../lib/api";
export const SiteContext = createContext<any>({
  site: {},
  pages: [],
  banners: [],
});
export function SiteProvider({ children }: { children: React.ReactNode }) {
  const [data, setData] = useState<any>({ site: {}, pages: [], banners: [] });
  useEffect(() => {
    const load = () =>
      api(surface() === "store" ? "/site" : "/branding")
        .then(setData)
        .catch(() => {});
    void load();
    window.addEventListener("focus", load);
    return () => window.removeEventListener("focus", load);
  }, []);
  return <SiteContext.Provider value={data}>{children}</SiteContext.Provider>;
}
export function ContentBlocks({ blocks }: { blocks: any[] }) {
  return (
    <>
      {blocks.map((b, i) =>
        b.type === "heading" ? (
          <h2 key={i} className="font-serif text-2xl">
            {b.text}
          </h2>
        ) : b.type === "image" ? (
          <img
            key={i}
            src={b.url}
            alt={b.text || ""}
            loading="lazy"
            className="rounded-2xl max-w-full"
          />
        ) : b.type === "link" ? (
          <a key={i} href={b.url} rel="noreferrer" className="underline">
            {b.text}
          </a>
        ) : (
          <p
            key={i}
            className="whitespace-pre-wrap text-sm leading-8 text-zinc-300"
          >
            {b.text}
          </p>
        ),
      )}
    </>
  );
}
export function ManagedPage({
  slug,
  fallback,
}: {
  slug: string;
  fallback?: React.ReactNode;
}) {
  const { pages } = useContext(SiteContext),
    p = pages.find((x: any) => x.slug === slug);
  if (!p)
    return (
      <>
        {fallback || (
          <div className="p-12 max-w-4xl mx-auto">
            <h1 className="font-serif text-3xl">{slug.replaceAll("-", " ")}</h1>
            <p className="mt-6">
              This policy is awaiting publication. Contact info@maysacosmetic.uk
              for assistance.
            </p>
          </div>
        )}
      </>
    );
  return (
    <article className="mx-auto max-w-4xl p-8 md:p-16 space-y-7">
      <h1 className="font-serif text-4xl">{p.title}</h1>
      <ContentBlocks blocks={JSON.parse(p.content_json)} />
    </article>
  );
}

export function BrandLogo(props: React.ImgHTMLAttributes<HTMLImageElement>) {
  const { site } = useContext(SiteContext);
  return <img {...props} src={site.logo || "/LOGO.png"} />;
}
