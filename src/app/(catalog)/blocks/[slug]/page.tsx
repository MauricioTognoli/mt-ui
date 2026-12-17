import { ItemRoute, itemRouteMetadata, staticParams, type ItemRouteProps } from "@/components/catalog/catalog-route";

export const dynamicParams = false;

export function generateStaticParams() {
  return staticParams("block");
}

export function generateMetadata(props: ItemRouteProps) {
  return itemRouteMetadata("block", props);
}

export default function Page(props: ItemRouteProps) {
  return <ItemRoute kind="block" params={props.params} />;
}
