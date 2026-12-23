import Link from "next/link";
import { Fragment } from "react";

/** A text with some of its phrases in bold and, if given, one phrase as a link. The words stay as written. */
export function MarkedText({
  text,
  bold = [],
  link,
}: {
  text: string;
  bold?: readonly string[];
  link?: { phrase: string; href: string };
}) {
  const phrases = [...bold, ...(link ? [link.phrase] : [])];
  if (phrases.length === 0) return <>{text}</>;
  const escaped = phrases.map((p) => p.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  return (
    <>
      {text.split(new RegExp(`(${escaped.join("|")})`)).map((part, i) => (
        <Fragment key={i}>
          {link && part === link.phrase ? (
            <Link href={link.href}>{part}</Link>
          ) : bold.includes(part) ? (
            <strong>{part}</strong>
          ) : (
            part
          )}
        </Fragment>
      ))}
    </>
  );
}
