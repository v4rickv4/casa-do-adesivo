import { brandConfig } from "@/config/brand.config";
import { cn } from "@/lib/utils/cn";

interface BrandSignatureProps {
  variant?: "dark" | "light";
  compact?: boolean;
  className?: string;
}

/**
 * Pure typographic & geometric vinyl-cut brand signature for CASA DO ADESIVO.
 * No invented logo or external raster image dependencies.
 */
export function BrandSignature({
  variant = "dark",
  compact = false,
  className,
}: BrandSignatureProps) {
  const isDark = variant === "dark";

  return (
    <div className={cn("inline-flex items-center gap-3 select-none", className)}>
      {/* Minimalist precision vinyl-cut emblem */}
      <svg
        width={compact ? 30 : 36}
        height={compact ? 30 : 36}
        viewBox="0 0 36 36"
        fill="none"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect
          x="1"
          y="1"
          width="34"
          height="34"
          rx="6"
          stroke={isDark ? "#292929" : "#D4D4D4"}
          strokeWidth="1.5"
          fill={isDark ? "#181818" : "#F5F5F5"}
        />
        <path
          d="M9 26L17.5 10H22L13.5 26H9Z"
          fill={isDark ? "#FFFFFF" : "#111111"}
        />
        <path
          d="M17.5 26L23.5 14.5H27.5L21.5 26H17.5Z"
          fill="#A3A3A3"
        />
      </svg>

      <div className="flex flex-col">
        <div className="flex items-center gap-2">
          <span
            className={cn(
              "font-heading font-extrabold tracking-[0.12em] uppercase leading-none",
              compact ? "text-sm sm:text-base" : "text-base sm:text-lg",
              isDark ? "text-white" : "text-[#111111]",
            )}
          >
            {brandConfig.brandName}
          </span>
        </div>
        <div className="mt-1 flex items-center gap-2">
          <span
            className={cn(
              "h-[1.5px] w-4",
              isDark ? "bg-[#A3A3A3]" : "bg-[#292929]",
            )}
            aria-hidden="true"
          />
          <span
            className={cn(
              "text-[10px] font-medium tracking-[0.22em] uppercase leading-none",
              isDark ? "text-[#A3A3A3]" : "text-[#525252]",
            )}
          >
            {brandConfig.partnerName} • Comunicação Visual
          </span>
        </div>
      </div>
    </div>
  );
}
