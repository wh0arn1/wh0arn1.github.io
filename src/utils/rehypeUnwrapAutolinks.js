/**
 * Rehype plugin that keeps bare URLs from becoming links.
 *
 * GFM turns any bare `https://…`, `www.…` or e-mail address into a link. In a
 * threat report those are usually IOCs (C2 URLs, phishing pages), which must
 * not be clickable. A link whose text is its own address — what GFM's
 * autolinks produce, `<https://…>` included — is turned into inline code so
 * the value still reads as an indicator and can be copied.
 *
 * Links written as `[text](url)` are left as they are: write sources that way.
 */
const SCHEMES = ["http://", "https://", "mailto:"];

const textOf = node =>
  node.children?.length === 1 && node.children[0].type === "text"
    ? node.children[0].value
    : undefined;

const isAutolink = node => {
  if (node.type !== "element" || node.tagName !== "a") return false;
  const href = String(node.properties?.href ?? "");
  const text = textOf(node);
  if (!href || text === undefined) return false;
  if (text === href) return true;
  return SCHEMES.some(scheme => href === scheme + text);
};

export const rehypeUnwrapAutolinks = () => tree => {
  const walk = node => {
    if (!node.children) return;
    node.children = node.children.map(child => {
      if (isAutolink(child)) {
        return {
          type: "element",
          tagName: "code",
          properties: { className: ["ioc"] },
          children: [{ type: "text", value: textOf(child) }],
        };
      }
      walk(child);
      return child;
    });
  };
  walk(tree);
};
