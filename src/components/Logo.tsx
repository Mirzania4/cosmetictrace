import { Leaf } from "lucide-react";

export function Logo({ inverted = false }: { inverted?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2">
      <span
        className={
          inverted
            ? "rounded-xl bg-sage p-1.5 text-forest"
            : "rounded-xl bg-forest p-1.5 text-forest-foreground"
        }
      >
        <Leaf className="h-4 w-4" />
      </span>
      <span className="font-display text-lg font-semibold">CosmeticTrace</span>
    </span>
  );
}
