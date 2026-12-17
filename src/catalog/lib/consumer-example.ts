export function consumerExample(itemId: string, source: string) {
  const ids = new Set([itemId]);
  const code = source.replace(/@\/registry\/mt-ui\/([\w-]+)/g, (_, id: string) => {
    ids.add(id);
    return "@/components/ui/" + id;
  });
  return { ids: [...ids], code };
}
