import type { ReactNode } from "react";

type MarkdownTextProps = {
  text: string;
  className?: string;
};

type ListItem = {
  ordered: boolean;
  text: string;
};

function parseListItem(line: string): ListItem | null {
  const match = line.match(/^\s*(?:([-+*])|(\d+)\.)\s+(.+)$/);
  if (!match) return null;
  return { ordered: Boolean(match[2]), text: match[3] ?? "" };
}

function lineAt(lines: string[], index: number): string {
  return lines[index] ?? "";
}

function isTableAt(lines: string[], index: number): boolean {
  return Boolean(
    lineAt(lines, index).includes("|") &&
    lineAt(lines, index + 1).match(/^\s*\|?\s*:?-{3,}:?\s*(?:\|\s*:?-{3,}:?\s*)+\|?\s*$/),
  );
}

function parseTableCells(line: string): string[] {
  return line
    .trim()
    .replace(/^\|/, "")
    .replace(/\|$/, "")
    .split(/(?<!\\)\|/)
    .map((cell) => cell.replace(/\\\|/g, "|").trim());
}

function isBlockStart(lines: string[], index: number): boolean {
  const line = lineAt(lines, index);
  return Boolean(
    line.trim() === "" ||
    /^#{1,3}\s+/.test(line) ||
    /^```/.test(line) ||
    /^\s*>/.test(line) ||
    parseListItem(line) ||
    /^\s*(?:---+|___+|\*\*\*+)\s*$/.test(line) ||
    isTableAt(lines, index),
  );
}

function safeHttpUrl(value: string): string | null {
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:" ? url.toString() : null;
  } catch {
    return null;
  }
}

function renderInline(text: string): ReactNode[] {
  const pattern =
    /(\*\*[^*]+\*\*|__[^_]+__|`[^`]+`|\*[^*]+\*|_[^_]+_|\[[^\]]+\]\(https?:\/\/[^)\s]+\)|(?<!\\)\|)/g;

  return text
    .split(pattern)
    .filter(Boolean)
    .map((part, index) => {
      const link = part.match(/^\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)$/);
      const linkLabel = link?.[1];
      const linkTarget = link?.[2];
      if (link && linkLabel !== undefined && linkTarget !== undefined) {
        const href = safeHttpUrl(linkTarget);
        return href ? (
          <a
            key={index}
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            className="font-medium text-forest underline underline-offset-2"
          >
            {linkLabel}
          </a>
        ) : (
          <span key={index}>{linkLabel}</span>
        );
      }

      if (
        (part.startsWith("**") && part.endsWith("**")) ||
        (part.startsWith("__") && part.endsWith("__"))
      ) {
        return (
          <strong key={index} className="font-semibold text-foreground">
            {part.slice(2, -2)}
          </strong>
        );
      }
      if (part.startsWith("`") && part.endsWith("`")) {
        return (
          <code key={index} className="rounded bg-muted px-1 py-0.5 font-mono text-[0.9em]">
            {part.slice(1, -1)}
          </code>
        );
      }
      if (
        (part.startsWith("*") && part.endsWith("*")) ||
        (part.startsWith("_") && part.endsWith("_"))
      ) {
        return <em key={index}>{part.slice(1, -1)}</em>;
      }
      if (part === "|") return " | ";
      return <span key={index}>{part.replace(/\\\|/g, "|")}</span>;
    });
}

export function MarkdownText({ text, className = "" }: MarkdownTextProps) {
  const lines = text.replace(/\r\n?/g, "\n").split("\n");
  const blocks: ReactNode[] = [];
  let index = 0;

  while (index < lines.length) {
    const line = lineAt(lines, index);
    if (!line.trim()) {
      index += 1;
      continue;
    }

    const heading = line.match(/^(#{1,3})\s+(.+?)\s*#*\s*$/);
    if (heading) {
      const level = heading[1]?.length ?? 1;
      const Heading = level === 1 ? "h2" : level === 2 ? "h2" : "h3";
      blocks.push(
        <Heading
          key={`heading-${index}`}
          className={`font-semibold leading-snug text-forest ${
            level < 3 ? "mt-4 text-base" : "mt-3 text-sm"
          }`}
        >
          {renderInline(heading[2] ?? "")}
        </Heading>,
      );
      index += 1;
      continue;
    }

    if (/^```/.test(line)) {
      const codeLines: string[] = [];
      index += 1;
      while (index < lines.length && !/^```/.test(lineAt(lines, index))) {
        codeLines.push(lineAt(lines, index));
        index += 1;
      }
      if (index < lines.length) index += 1;
      blocks.push(
        <pre
          key={`code-${index}`}
          className="my-2 overflow-x-auto rounded-lg bg-muted p-3 text-xs leading-relaxed"
        >
          <code>{codeLines.join("\n")}</code>
        </pre>,
      );
      continue;
    }

    if (/^\s*>/.test(line)) {
      const quoteLines: string[] = [];
      while (index < lines.length && /^\s*>/.test(lineAt(lines, index))) {
        quoteLines.push(
          lineAt(lines, index)
            .replace(/^\s*>\s?/, "")
            .trim(),
        );
        index += 1;
      }
      blocks.push(
        <blockquote
          key={`quote-${index}`}
          className="my-2 rounded-r-lg border-l-4 border-amber-400 bg-amber-50 px-3 py-2 text-sm italic leading-relaxed text-amber-950"
        >
          {renderInline(quoteLines.join("\n"))}
        </blockquote>,
      );
      continue;
    }

    if (isTableAt(lines, index)) {
      const headers = parseTableCells(line);
      index += 2;
      const rows: string[][] = [];
      while (
        index < lines.length &&
        lineAt(lines, index).trim() &&
        lineAt(lines, index).includes("|")
      ) {
        rows.push(parseTableCells(lineAt(lines, index)));
        index += 1;
      }
      blocks.push(
        <div
          key={`table-${index}`}
          className="my-3 max-w-full overflow-x-auto rounded-lg border border-sage/40"
        >
          <table className="w-full min-w-max border-collapse text-left text-xs">
            <thead className="bg-forest text-white">
              <tr>
                {headers.map((header, cellIndex) => (
                  <th key={cellIndex} scope="col" className="px-3 py-2 font-semibold">
                    {renderInline(header)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row, rowIndex) => (
                <tr key={rowIndex} className="border-t border-sage/30 bg-[#fffdf7] even:bg-white">
                  {headers.map((_, cellIndex) => (
                    <td key={cellIndex} className="px-3 py-2 align-top text-foreground">
                      {renderInline(row[cellIndex] ?? "")}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>,
      );
      continue;
    }

    const listItem = parseListItem(line);
    if (listItem) {
      const items: string[] = [];
      const ordered = listItem.ordered;
      while (index < lines.length) {
        const nextItem = parseListItem(lineAt(lines, index));
        if (!nextItem || nextItem.ordered !== ordered) break;
        items.push(nextItem.text);
        index += 1;
      }
      const List = ordered ? "ol" : "ul";
      blocks.push(
        <List
          key={`list-${index}`}
          className={`my-3 space-y-1.5 pl-5 text-sm leading-[1.75] marker:text-sage ${
            ordered ? "list-decimal" : "list-disc"
          }`}
        >
          {items.map((item, itemIndex) => (
            <li key={itemIndex} className="pl-1">
              {renderInline(item)}
            </li>
          ))}
        </List>,
      );
      continue;
    }

    if (/^\s*(?:---+|___+|\*\*\*+)\s*$/.test(line)) {
      blocks.push(<hr key={`rule-${index}`} className="my-3 border-sage/40" />);
      index += 1;
      continue;
    }

    const paragraph: string[] = [];
    while (index < lines.length && !isBlockStart(lines, index)) {
      paragraph.push(lineAt(lines, index).trim());
      index += 1;
    }
    if (paragraph.length === 0) {
      paragraph.push(line.trim());
      index += 1;
    }
    blocks.push(
      <p key={`paragraph-${index}`} className="whitespace-pre-line text-sm leading-[1.75]">
        {renderInline(paragraph.join("\n"))}
      </p>,
    );
  }

  return <div className={`min-w-0 space-y-2 wrap-break-word ${className}`}>{blocks}</div>;
}
