import React from "react";
import clinicLogo from "../assets/cliniclogo.png";

interface Props {
  size?: "sm" | "md";
  className?: string;
}

export const TbibLogo: React.FC<Props> = ({ size = "sm", className = "" }) => {
  const dim = size === "sm" ? "w-8 h-8" : "w-12 h-12";
  return (
    <img
      src={clinicLogo}
      alt="Hakim"
      className={`${dim} object-contain shrink-0 ${className}`}
    />
  );
};
