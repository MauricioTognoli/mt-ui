import { ItemRoute, itemRouteMetadata, staticParams, type ItemRouteProps } from "@/components/catalog/catalog-route";

export const dynamicParams = false;

export function generateStaticParams() {
  return staticParams("component");
}

export function generateMetadata(props: ItemRouteProps) {
  return itemRouteMetadata("component", props);
}

export default function Page(props: ItemRouteProps) {
  return <ItemRoute kind="component" params={props.params} />;
}
