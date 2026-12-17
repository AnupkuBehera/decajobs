"use client";

import { useEffect, useRef, useState } from "react";

interface AdSenseUnitProps {
  slot?: string;
  format?: "auto" | "fluid" | "rectangle" | "horizontal";
  responsive?: boolean;
  className?: string;
  label?: string;
}

declare global {
  interface Window {
    adsbygoogle?: Array<Record<string, unknown>>;
  }
}

export function AdSenseUnit({
  slot = "default",
  format = "auto",
  responsive = true,
  className = "",
  label = "Advertisement",
}: AdSenseUnitProps) {
  const adRef = useRef<HTMLModElement>(null);
  const isLoadedRef = useRef(false);
  const [hasAdFilled, setHasAdFilled] = useState(false);

  const effectiveSlot =
    slot === "default"
      ? process.env.NEXT_PUBLIC_ADSENSE_SLOT_BANNER || slot
      : slot === "inarticle"
        ? process.env.NEXT_PUBLIC_ADSENSE_SLOT_INARTICLE || slot
        : slot;

  // Google AdSense policies strictly allow ONLY "Advertisement" or "Sponsored Links"
  const safeLabel =
    label === "Sponsored Links" ? "Sponsored Links" : "Advertisement";

  useEffect(() => {
    try {
      if (typeof window !== "undefined" && !isLoadedRef.current) {
        if (adRef.current && adRef.current.innerHTML.trim() === "") {
          (window.adsbygoogle = window.adsbygoogle || []).push({});
          isLoadedRef.current = true;
        }
      }
    } catch {
      // Ignore push errors when AdBlock or AdSense review mode is active
    }

    const checkFilled = () => {
      if (!adRef.current) return false;
      const adStatus = adRef.current.getAttribute("data-ad-status");
      if (adStatus === "unfilled") {
        setHasAdFilled(false);
        return true;
      }
      const isFilled =
        adStatus === "filled" ||
        adRef.current.children.length > 0 ||
        adRef.current.offsetHeight > 20;
      if (isFilled) {
        setHasAdFilled(true);
        return true;
      }
      return false;
    };

    const el = adRef.current;
    let observer: MutationObserver | null = null;
    if (el && typeof MutationObserver !== "undefined") {
      observer = new MutationObserver(() => {
        checkFilled();
      });
      observer.observe(el, {
        attributes: true,
        attributeFilter: ["data-ad-status", "data-adsbygoogle-status"],
        childList: true,
      });
    }

    // Immediate check + fallback pollers for slow networks
    checkFilled();
    const earlyTimer = setTimeout(checkFilled, 1500);
    const lateTimer = setTimeout(checkFilled, 6000);
    return () => {
      observer?.disconnect();
      clearTimeout(earlyTimer);
      clearTimeout(lateTimer);
    };
  }, []);

  return (
    <div className={`text-center overflow-hidden transition-all ${hasAdFilled ? "my-4" : "my-0"} ${className}`}>
      {hasAdFilled && (
        <span className="block text-[10px] font-semibold tracking-wider text-neutral-400 uppercase mb-1">
          {safeLabel}
        </span>
      )}
      <ins
        ref={adRef}
        className="adsbygoogle block w-full"
        style={{ display: "block" }}
        data-ad-client="ca-pub-7950314044956492"
        data-ad-slot={typeof effectiveSlot === "string" && /^\d+$/.test(effectiveSlot) ? effectiveSlot : undefined}
        data-ad-format={format}
        data-full-width-responsive={responsive ? "true" : "false"}
      />
    </div>
  );
}
