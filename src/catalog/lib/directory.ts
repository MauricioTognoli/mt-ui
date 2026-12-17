import { getCategoriesWithItems, getPublicItems } from "./queries";
import { itemHref, kindRoutes, listHref } from "./routes";
import { displayTitle, itemCategoryIds } from "./select";

export function getDirectory() {
  return (["component", "block"] as const).map((kind) => {
    const categories = getCategoriesWithItems(kind);
    const items = getPublicItems(kind).map((item) => ({
      title: displayTitle(item),
      href: itemHref(item),
      category: item.category,
      keywords: [item.id, item.description, ...item.tags,
        ...categories.filter(({ id }) => itemCategoryIds(item).includes(id)).map(({ title }) => title),
      ].join(" "),
    }));
    return {
      ...kindRoutes[kind],
      items,
      groups: categories.map(({ id, title }) => ({
        title,
        href: listHref(kind, id),
        links: items.filter((item) => item.category === id).map(({ title, href }) => ({ title, href })),
      })),
    };
  });
}

export function searchEntries() {
  const directory = getDirectory();
  return [
    ...directory.flatMap(({ items, label }) => items.map(({ title, href, keywords }) => ({ title, href, keywords, section: label }))),
    ...directory.flatMap(({ groups, label }) => groups.map(({ title, href }) => ({ title, href, keywords: "category categoría", section: label }))),
    ...directory.map(({ label, path, noun }) => ({ title: label, href: path, keywords: noun === "block" ? "bloques" : "componentes", section: "MT UI" })),
    { title: "Home", href: "/", keywords: "inicio", section: "MT UI" },
    { title: "Playground", href: "/playground", keywords: "demos", section: "MT UI" },
    { title: "Foundations", href: "/playground/foundations", keywords: "tokens colors typography colores tipografía", section: "Playground" },
  ];
}

export type SearchEntry = ReturnType<typeof searchEntries>[number];
