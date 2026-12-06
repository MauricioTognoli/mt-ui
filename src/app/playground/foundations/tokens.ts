import registry from "../../../../registry.json";

type ThemeItem = {
  name: string;
  cssVars: { light: Record<string, string>; dark: Record<string, string> };
};

const themeItem = (registry.items as unknown as ThemeItem[]).find((item) => item.name === "mt-theme");
if (!themeItem) throw new Error("registry.json no define mt-theme");

const { light, dark } = themeItem.cssVars;

export const lightTokens: Record<string, string> = light;
export const darkTokens: Record<string, string> = dark;
export const baseRadius = light.radius;

export type TokenInfo = {
  name: string;
  cssVar: string;
  tailwindClass: string;
  light: string;
  dark: string;
  translucent: boolean;
};

function tailwindClassFor(name: string) {
  if (name === "border") return "border-border";
  if (name === "input") return "border-input";
  if (name === "ring") return "outline-ring";
  if (name === "foreground" || name.endsWith("-foreground")) return `text-${name}`;
  return `bg-${name}`;
}

function tokenInfo(name: string): TokenInfo {
  return {
    name,
    cssVar: `--${name}`,
    tailwindClass: tailwindClassFor(name),
    light: light[name],
    dark: dark[name],
    translucent: light[name].includes("/") || dark[name].includes("/"),
  };
}

export const tokenGroups: { id: string; title: string; tokens: TokenInfo[] }[] = [
  { id: "base", title: "Base", names: ["background", "foreground"] },
  {
    id: "surfaces",
    title: "Surfaces",
    names: ["card", "card-foreground", "popover", "popover-foreground"],
  },
  {
    id: "brand",
    title: "Brand",
    names: ["primary", "primary-foreground", "accent", "accent-foreground"],
  },
  {
    id: "secondary-muted",
    title: "Secondary y muted",
    names: ["secondary", "secondary-foreground", "muted", "muted-foreground"],
  },
  {
    id: "states",
    title: "Semantic states",
    names: [
      "destructive",
      "destructive-foreground",
      "mt-success",
      "mt-success-foreground",
      "mt-warning",
      "mt-warning-foreground",
      "mt-info",
      "mt-info-foreground",
    ],
  },
  { id: "borders-focus", title: "Borders and focus", names: ["border", "input", "ring"] },
].map(({ names, ...group }) => ({ ...group, tokens: names.map(tokenInfo) }));
