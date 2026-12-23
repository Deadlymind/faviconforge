/** What the kit's `readableSize` writes in an English browser, for files below one megabyte. */
export function englishSize(bytes: number): string {
  const large = bytes >= 1000;
  const value = large ? bytes / 1000 : bytes;
  return `${value.toLocaleString("en", { maximumFractionDigits: large && value < 10 ? 1 : 0 })} ${large ? "KB" : "B"}`;
}
