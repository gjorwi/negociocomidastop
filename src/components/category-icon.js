import { UtensilsCrossed } from "lucide-react";

const TONES = [
  "bg-[#FBE3D2] text-[#B33A0D]",
  "bg-[#FFF0C2] text-[#8A5A00]",
  "bg-[#E4F0E1] text-[#2F7A3D]",
  "bg-[#F0E6DA] text-[#6A4A2F]",
  "bg-[#E9E4F5] text-[#5B4B8A]",
  "bg-[#E2F0F4] text-[#256B7A]",
];

const SIZES = {
  xs: { box: "h-5 w-5 rounded-md", icon: "h-3 w-3" },
  sm: { box: "h-6 w-6 rounded-lg", icon: "h-3.5 w-3.5" },
  md: { box: "h-11 w-11 rounded-2xl", icon: "h-5 w-5" },
  lg: { box: "h-20 w-20 rounded-[24px]", icon: "h-9 w-9" },
};

function categorySeed(category) {
  if (typeof category === "string") return category;
  return String(
    category?.id || category?.key || category?.categoryKey || category?.label || "",
  );
}

export function categoryTone(category) {
  const seed = categorySeed(category);
  let hash = 0;
  for (let index = 0; index < seed.length; index += 1) {
    hash = (hash * 31 + seed.charCodeAt(index)) % 9973;
  }
  return TONES[hash % TONES.length];
}

export function CategoryIcon({ category, size = "md", className = "" }) {
  const dimensions = SIZES[size] || SIZES.md;
  return (
    <span
      aria-hidden="true"
      className={`inline-flex shrink-0 items-center justify-center ${dimensions.box} ${categoryTone(
        category,
      )} ${className}`}
    >
      <UtensilsCrossed className={dimensions.icon} />
    </span>
  );
}
