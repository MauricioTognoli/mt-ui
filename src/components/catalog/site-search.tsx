import { searchEntries } from "@/catalog/lib/directory";
import { SearchDialog } from "./search-dialog";

export function SiteSearch({ english = false }: { english?: boolean }) {
  return <SearchDialog english={english} entries={searchEntries()} />;
}
