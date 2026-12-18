import { searchEntries } from "@/catalog/lib/directory";
import { SearchDialog } from "./search-dialog";

export function SiteSearch() {
  return <SearchDialog entries={searchEntries()} />;
}
