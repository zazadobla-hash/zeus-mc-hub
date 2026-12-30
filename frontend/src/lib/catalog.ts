// All downloads stream through the backend so they keep their real filename (.jar / .mcaddon / .mcpack).
export function catalogDownloadUrl(source: string, sourceId: string, fileId: string, filename: string): string {
  const safeName = filename || "zeuslc-download.bin";
  return `/api/catalog/download/${source}/${sourceId}/${fileId}?filename=${encodeURIComponent(safeName)}`;
}
