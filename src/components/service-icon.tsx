import {
  BedDouble,
  Flame,
  Footprints,
  Package,
  Shirt,
  Sparkles,
  Zap,
} from "lucide-react";

export function ServiceIcon({
  name,
  className,
}: {
  name: string;
  className?: string;
}) {
  const lower = name.toLowerCase();
  if (lower.includes("express")) {
    return <Zap className={className} aria-hidden="true" />;
  }
  if (
    lower.includes("bed") ||
    lower.includes("selimut") ||
    lower.includes("gorden")
  ) {
    return <BedDouble className={className} aria-hidden="true" />;
  }
  if (lower.includes("sepatu")) {
    return <Footprints className={className} aria-hidden="true" />;
  }
  if (lower.includes("setrika")) {
    return <Flame className={className} aria-hidden="true" />;
  }
  if (lower.includes("lipat")) {
    return <Package className={className} aria-hidden="true" />;
  }
  if (lower.includes("kering")) {
    return <Shirt className={className} aria-hidden="true" />;
  }
  return <Sparkles className={className} aria-hidden="true" />;
}
