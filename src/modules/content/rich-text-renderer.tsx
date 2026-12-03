import { Fragment, type ReactNode } from "react";
import {
  richTextDocumentSchema,
  type RichTextBlock,
  type RichTextInlineNode,
} from "./contracts";

function renderInline(nodes: RichTextInlineNode[], keyPrefix: string): ReactNode[] {
  return nodes.map((node, index) => {
    const key = `${keyPrefix}-${index}`;

    if (node.type === "link") {
      const external = node.href.startsWith("https://") || node.href.startsWith("http://");
      return (
        <a
          key={key}
          href={node.href}
          target={external ? "_blank" : undefined}
          rel={external ? "noopener noreferrer" : undefined}
        >
          {node.text}
        </a>
      );
    }

    let content: ReactNode = node.text;
    for (const mark of node.marks ?? []) {
      switch (mark) {
        case "bold":
          content = <strong>{content}</strong>;
          break;
        case "italic":
          content = <em>{content}</em>;
          break;
        case "code":
          content = <code>{content}</code>;
          break;
        case "strike":
          content = <del>{content}</del>;
          break;
      }
    }

    return <Fragment key={key}>{content}</Fragment>;
  });
}

function renderBlock(block: RichTextBlock, index: number): ReactNode {
  const key = `block-${index}`;

  switch (block.type) {
    case "paragraph":
      return <p key={key}>{renderInline(block.content, key)}</p>;
    case "heading":
      return block.level === 2
        ? <h2 key={key}>{renderInline(block.content, key)}</h2>
        : <h3 key={key}>{renderInline(block.content, key)}</h3>;
    case "bulletList":
    case "orderedList": {
      const Tag = block.type === "bulletList" ? "ul" : "ol";
      return (
        <Tag key={key}>
          {block.items.map((item, itemIndex) => (
            <li key={`${key}-item-${itemIndex}`}>
              {renderInline(item.content, `${key}-item-${itemIndex}`)}
            </li>
          ))}
        </Tag>
      );
    }
    case "blockquote":
      return <blockquote key={key}>{renderInline(block.content, key)}</blockquote>;
    case "codeBlock":
      return (
        <pre key={key}>
          <code data-language={block.language ?? "text"}>{block.text}</code>
        </pre>
      );
    case "divider":
      return <hr key={key} />;
  }
}

export function RichTextRenderer({
  document,
  className,
}: {
  document: unknown;
  className?: string;
}) {
  const parsed = richTextDocumentSchema.safeParse(document);
  if (!parsed.success) return null;

  return (
    <div className={className}>
      {parsed.data.blocks.map(renderBlock)}
    </div>
  );
}
