import { useState } from "react";
import { cn } from "@/lib/utils";

const DEFAULT_PRODUCT_IMAGE = "/images/products/product-placeholder.svg";
const PRODUCT_IMAGE_FALLBACKS: Record<string, string> = {
  "Facial Wash Ekstrak Bengkoang & Lidah Buaya": "/images/products/facial-wash-bengkoang-aloe.svg",
  "Moisturizer Minyak Kelapa & Centella": "/images/products/moisturizer-coconut-centella.svg",
  "Essence Kopi & Niacinamide": "/images/products/essence-coffee-niacinamide.svg",
};

export function getProductImageFallback(productName: string): string {
  return PRODUCT_IMAGE_FALLBACKS[productName] ?? DEFAULT_PRODUCT_IMAGE;
}

type ProductImageProps = {
  productName: string;
  imageUrl?: string | null;
  className?: string;
  loading?: "eager" | "lazy";
};

export function ProductImage({ productName, imageUrl, className, loading }: ProductImageProps) {
  const fallbackImage = getProductImageFallback(productName);
  const [src, setSrc] = useState(imageUrl?.trim() || fallbackImage);
  const [unavailable, setUnavailable] = useState(false);

  if (unavailable) {
    return (
      <div
        role="img"
        aria-label={`${productName}: gambar tidak tersedia`}
        className={cn(
          "flex items-center justify-center bg-sage-soft p-4 text-center text-sm text-muted-foreground",
          className,
        )}
      >
        Gambar tidak tersedia
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={productName}
      loading={loading}
      className={className}
      onError={() => {
        if (src !== fallbackImage) {
          setSrc(fallbackImage);
        } else {
          setUnavailable(true);
        }
      }}
    />
  );
}
