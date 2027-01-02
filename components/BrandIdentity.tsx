import React, { useContext, useEffect, useState } from "react";
import { SiteContext } from "./ManagedContent";
export default function BrandIdentity() {
  const { site } = useContext(SiteContext);
  const source = site.logo || "/assets/maysa-mark-transparent.png";
  const monochrome =
    site.logoMonochrome ?? source.endsWith("/maysa-mark-transparent.png");
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [source]);
  return (
    <span className="brand-identity">
      <span className="brand-mark">
        {failed ? (
          <span aria-label="MAYSA monogram">MC</span>
        ) : (
          <img
            src={source}
            alt="MAYSA COSMETIC logo"
            className={monochrome ? "brand-monochrome" : undefined}
            onError={() => setFailed(true)}
          />
        )}
      </span>
      <span className="brand-name">
        MAYSA
        <br />
        COSMETIC
      </span>
    </span>
  );
}
