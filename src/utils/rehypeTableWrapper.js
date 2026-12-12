/**
 * Rehype plugin that wraps each table in a focusable, horizontally scrollable
 * `div.table-wrapper`, so wide tables scroll inside the post on small screens
 * instead of widening the page. `tabindex="0"` lets keyboard users scroll it.
 * An outer `div.table-frame` carries the frame and the edge fades that show a
 * table continues past the side (set by the post page's script).
 *
 * Inline code in a cell that is longer than LONG characters (URLs, hashes,
 * file paths) gets the class `long`, so CSS can let only those values wrap
 * and keep short ones (task names, file names) whole. Hashes are never
 * marked: they stay on one line so they read and copy as one value.
 */
const LONG = 24;
const HASH = /^[0-9a-f]{32,128}$/i;

const textOf = node =>
  node.type === "text" ? node.value : (node.children ?? []).map(textOf).join("");

const textLength = node =>
  node.type === "text"
    ? node.value.length
    : (node.children ?? []).reduce((n, c) => n + textLength(c), 0);

const markLongCode = node => {
  for (const child of node.children ?? []) {
    if (
      child.type === "element" &&
      child.tagName === "code" &&
      textLength(child) > LONG &&
      !HASH.test(textOf(child).trim())
    ) {
      const cls = child.properties.className ?? [];
      child.properties.className = [...[].concat(cls), "long"];
    } else {
      markLongCode(child);
    }
  }
};
export const rehypeTableWrapper = () => tree => {
  const wrap = node => {
    if (!node.children) return;

    node.children = node.children.map(child => {
      if (child.type === "element" && child.tagName === "table") {
        markLongCode(child);
        return {
          type: "element",
          tagName: "div",
          properties: { className: ["table-frame"] },
          children: [
            {
              type: "element",
              tagName: "div",
              properties: { className: ["table-wrapper"], tabIndex: 0 },
              children: [child],
            },
          ],
        };
      }
      wrap(child);
      return child;
    });
  };

  wrap(tree);
};
