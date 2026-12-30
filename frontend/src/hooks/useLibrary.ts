import { useMemo } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { apiGet, apiPost } from "@/lib/api";
import type { CatalogFile, CatalogItem, LibraryItem } from "@/lib/types";

export function useLibrary() {
  return useQuery({ queryKey: ["library"], queryFn: () => apiGet<LibraryItem[]>("/library"), retry: false });
}

export function useLibraryIndex() {
  const library = useLibrary();
  const addedKeys = useMemo(() => new Set((library.data ?? []).map((i) => `${i.source}:${i.source_id}`)), [library.data]);
  return { library, addedKeys };
}

export function useAddToLibrary() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: { item: CatalogItem; file?: CatalogFile | null }) =>
      apiPost<LibraryItem>("/library", {
        source: payload.item.source,
        source_id: payload.item.source_id,
        kind: payload.item.kind,
        slug: payload.item.slug,
        title: payload.item.title,
        icon_url: payload.item.icon_url,
        loaders: payload.item.loaders,
        latest_filename: payload.file?.filename ?? "",
        latest_file_id: payload.file?.file_id ?? "",
        project_url: payload.item.project_url,
      }),
    onSuccess: (saved) => {
      queryClient.invalidateQueries({ queryKey: ["library"] });
      toast.success(`"${saved.title}" salvo na Minha Biblioteca`);
    },
    onError: () => toast.error("Não foi possível salvar na biblioteca"),
  });
}
