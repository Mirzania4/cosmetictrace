import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { MarkdownText } from "@/components/MarkdownText";

describe("MarkdownText", () => {
  it("renders common Markdown blocks as safe semantic elements", () => {
    const { container } = render(
      <MarkdownText
        text={`## Ringkasan
Gunakan **pelembap**.

- Pagi
- Malam

| Kategori | Fungsi |
| --- | --- |
| Serum | Bahan aktif |

> Catatan penting
<script>alert("x")</script>`}
      />,
    );

    expect(screen.getByRole("heading", { level: 2, name: "Ringkasan" })).toBeInTheDocument();
    expect(screen.getByText("pelembap").tagName).toBe("STRONG");
    expect(screen.getAllByRole("listitem")).toHaveLength(2);
    expect(screen.getByRole("table")).toBeInTheDocument();
    expect(screen.getByText("Catatan penting").closest("blockquote")).toBeInTheDocument();
    expect(container.querySelector("script")).toBeNull();
    expect(container.textContent).toContain('<script>alert("x")</script>');
  });

  it("preserves line breaks and spaces around pipe characters in prose", () => {
    const { container } = render(
      <MarkdownText text={"Pemeriksaan:\nHash cocok|pencatat resmi\nKode: " + "A".repeat(140)} />,
    );

    const paragraph = container.querySelector("p");
    expect(paragraph).toHaveClass("whitespace-pre-line");
    expect(paragraph?.textContent).toBe(
      "Pemeriksaan:\nHash cocok | pencatat resmi\nKode: " + "A".repeat(140),
    );
  });
});
