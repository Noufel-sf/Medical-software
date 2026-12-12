import React from "react";

interface Props {
  size?: "sm" | "md";
  className?: string;
}

export const TbibLogo: React.FC<Props> = ({ size = "sm", className = "" }) => {
  const dim = size === "sm" ? "w-7 h-7" : "w-10 h-10";
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 32 32"
      fill="none"
      aria-label="Tbib"
      className={`${dim} shrink-0 ${className}`}
    >
      <rect width="32" height="32" fill="var(--color-primary, #2563EB)" />
      <path d="M14 7H18V14H25V18H18V25H14V18H7V14H14V7Z" fill="var(--color-primary-foreground, #FFFFFF)" />
      <path
        d="M9 16H12.5L14.5 12L17.5 20L19.5 16H23"
        stroke="var(--color-primary, #2563EB)"
        strokeWidth="1.8"
        strokeLinecap="square"
        strokeLinejoin="miter"
      />
    </svg>
  );
};
