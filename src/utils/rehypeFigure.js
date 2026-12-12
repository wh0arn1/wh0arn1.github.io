/**
 * Rehype plugin that turns a paragraph holding only one picture into a
 * `figure` with the picture's alt text as its caption, so every screenshot
 * states its point in one line under it. The alt text stays on the image for
 * screen readers; the caption is hidden from them (it repeats the alt).
 */
const isBlank = node => node.type === "text" && !node.value.trim();

export const rehypeFigure = () => tree => {
  const walk = node => {
    for (const [i, child] of (node.children ?? []).entries()) {
      if (child.type !== "element") continue;
      if (child.tagName === "p") {
        const kids = child.children.filter(k => !isBlank(k));
        const img = kids.length === 1 ? kids[0] : undefined;
        const alt = img?.tagName === "img" ? String(img.properties?.alt ?? "") : "";
        if (alt.trim()) {
          node.children[i] = {
            type: "element",
            tagName: "figure",
            properties: {},
            children: [
              img,
              {
                type: "element",
                tagName: "figcaption",
                properties: { ariaHidden: "true" },
                children: [{ type: "text", value: alt }],
              },
            ],
          };
          continue;
        }
      }
      walk(child);
    }
  };
  walk(tree);
};
