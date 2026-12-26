"use client";

import React, { useState } from "react";
import { getCountryFlag } from "@/lib/countries";

interface CountryFlagProps {
  code?: string | null;
  name?: string | null;
  size?: "xs" | "sm" | "md" | "lg";
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<CountryFlagProps["size"]>, string> = {
  xs: "w-4 h-4",
  sm: "w-5 h-5",
  md: "w-7 h-7",
  lg: "w-8 h-8",
};

export function CountryFlag({
  code,
  name,
  size = "sm",
  className = "",
}: CountryFlagProps) {
  const [imgError, setImgError] = useState(false);
  const cleanCode = typeof code === "string" ? code.trim().toUpperCase() : "";
  if (!/^[A-Z]{2}$/.test(cleanCode)) return null;

  const label = name || cleanCode;
  const sizeCls = SIZE_CLASSES[size];

  if (imgError) {
    return (
      <span
        title={label}
        aria-label={label}
        className={`inline-flex items-center justify-center rounded-full bg-secondary border border-border/60 text-xs leading-none shrink-0 ${sizeCls} ${className}`}
      >
        {getCountryFlag(cleanCode)}
      </span>
    );
  }

  return (
    <span
      title={label}
      className={`inline-flex items-center justify-center rounded-full overflow-hidden border border-border/60 bg-secondary shrink-0 ${sizeCls} ${className}`}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={`https://flagcdn.com/w80/${cleanCode.toLowerCase()}.png`}
        alt={label}
        loading="lazy"
        onError={() => setImgError(true)}
        className="w-full h-full object-cover"
      />
    </span>
  );
}
