/** What a card's author wrote, as React elements: never an HTML string, so nothing it says runs. */
import ReactMarkdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";

/** Where a link may lead: the web, mail, or a path with no scheme. Any other scheme is text. */
const SAFE = /^(https?:|mailto:|(?![a-z][a-z0-9+.-]*:))/i;
const PLUGINS = [remarkGfm];
const PARTS: Components = { a: ({ href = "", children }) => SAFE.test(href) ? <a href={href} target="_top" rel="noopener">{children}</a> : <>{children}</> };

export function Markdown({ text }: { text: string }) {
  return <div className="rd-prose"><ReactMarkdown remarkPlugins={PLUGINS} components={PARTS}>{text}</ReactMarkdown></div>;
}
