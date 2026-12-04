import React from "react";

interface BrandLogoProps {
  size?: "sm" | "md" | "lg";
  subtitle?: string;
}

export function BrandLogo({ size = "md", subtitle }: BrandLogoProps) {
  const boxSize =
    size === "sm" ? "w-7 h-7" : size === "lg" ? "w-10 h-10" : "w-8 h-8";
  const textSize =
    size === "sm" ? "text-sm" : size === "lg" ? "text-xl" : "text-base";

  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      <div
        className={`${boxSize} rounded-lg bg-indigo-600 flex items-center justify-center shadow-sm shadow-indigo-600/20 shrink-0`}
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          className="w-4/6 h-4/6 text-white"
          aria-hidden="true"
        >
          <path
            d="M4 18V6L9.5 13L12 9.5L14.5 13L20 6V18"
            stroke="currentColor"
            strokeWidth="2.3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="12" cy="5" r="1.5" fill="currentColor" />
        </svg>
      </div>
      <div className="leading-tight">
        <span className={`${textSize} font-semibold tracking-tight text-slate-900 block`}>
          Meridian
        </span>
        {subtitle && (
          <span className="text-[11px] font-medium text-slate-500 block">
            {subtitle}
          </span>
        )}
      </div>
    </div>
  );
}
