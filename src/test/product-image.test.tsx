import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ProductImage } from "@/components/ProductImage";

describe("ProductImage", () => {
  it("uses a product-specific local image when no image URL is set", () => {
    render(
      <ProductImage productName="Facial Wash Ekstrak Bengkoang & Lidah Buaya" imageUrl={null} />,
    );

    expect(screen.getByRole("img")).toHaveAttribute(
      "src",
      "/images/products/facial-wash-bengkoang-aloe.svg",
    );
  });

  it("falls back from a broken image and avoids rendering a broken-image icon if fallback also fails", () => {
    render(
      <ProductImage productName="Produk Uji" imageUrl="https://invalid.example/product.png" />,
    );

    const originalImage = screen.getByRole("img");
    fireEvent.error(originalImage);

    const fallbackImage = screen.getByRole("img");
    expect(fallbackImage).toHaveAttribute("src", "/images/products/product-placeholder.svg");
    fireEvent.error(fallbackImage);

    expect(
      screen.getByRole("img", { name: "Produk Uji: gambar tidak tersedia" }),
    ).toHaveTextContent("Gambar tidak tersedia");
    expect(document.querySelector("img")).not.toBeInTheDocument();
  });
});
