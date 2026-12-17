import type { ComponentType } from "react";

export type CatalogStatus = "draft" | "experimental" | "published";

export type ContentKind = "component" | "block";

export interface CatalogCategory {
  id: string;
  title: string;
  description: string;
  order: number;
}

export interface CatalogExample {
  id: string;
  title: string;
  description?: string;
}

export interface CatalogSeo {
  title?: string;
  description?: string;
}

export interface CatalogEntry {
  status: CatalogStatus;
  slug?: string;
  category: string;
  categories?: string[];
  tags?: string[];
  publishedAt?: string;
  featured?: boolean;
  defaultExample?: string;
  examples: CatalogExample[];
  related?: string[];
  seo?: CatalogSeo;
}

export interface CatalogFile {
  path: string;
  type: string;
  target?: string;
}

export interface CatalogDependencies {
  external: string[];
  local: string[];
  shadcn: string[];
}

export interface CatalogTraits {
  animated: boolean;
  customCss: boolean;
  multiFile: boolean;
}

export interface CatalogItem {
  id: string;
  kind: ContentKind;
  slug: string;
  status: CatalogStatus;
  title: string;
  description: string;
  registryType: string;
  category: string;
  categories: string[];
  tags: string[];
  publishedAt?: string;
  featured: boolean;
  defaultExample?: string;
  examples: CatalogExample[];
  related: string[];
  seo?: CatalogSeo;
  files: CatalogFile[];
  dependencies: CatalogDependencies;
  traits: CatalogTraits;
}

export interface CatalogManifest {
  includesDrafts: boolean;
  categories: CatalogCategory[];
  items: CatalogItem[];
}

export interface CatalogExampleModule {
  default: ComponentType;
}

export type CatalogExampleLoaders = Record<string, Record<string, () => Promise<CatalogExampleModule>>>;
