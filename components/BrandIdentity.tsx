import React, { useContext, useEffect, useState } from "react";
import { SiteContext } from "./ManagedContent";
export default function BrandIdentity() {
  const { site } = useContext(SiteContext);
  const source = site.logo || "/LOGO.png";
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
