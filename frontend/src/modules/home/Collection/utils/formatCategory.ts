export function formatCategory(value?: string | null): string {
  const label = value?.trim() || "OTHER";
  const key = label.toUpperCase().replace(/[\s-]/g, "");
  if (["CD", "CDR", "CDRW", "CDV", "HDCD", "ALLMEDIA"].includes(key))
    return "CD";
  return label.toLocaleUpperCase("en-US");
}
