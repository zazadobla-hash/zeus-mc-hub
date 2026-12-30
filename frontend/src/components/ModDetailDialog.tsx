import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { Download, ExternalLink, Loader2, Plus, Star, Zap } from "lucide-react";
import { apiGet } from "@/lib/api";
import type { CatalogDetail, CatalogItem } from "@/lib/types";
import { catalogDownloadUrl } from "@/lib/catalog";
import { formatCount, formatDate, formatSize } from "@/lib/format";
import { useAddToLibrary, useLibraryIndex } from "@/hooks/useLibrary";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";

interface ModDetailDialogProps {
  item: CatalogItem | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function ModDetailDialog({ item, open, onOpenChange }: ModDetailDialogProps) {
  const { addedKeys } = useLibraryIndex();
  const addToLibrary = useAddToLibrary();

  const detail = useQuery({
    queryKey: ["catalog-item", item?.source, item?.source_id, item?.kind],
    queryFn: () => apiGet<CatalogDetail>(`/catalog/item/${item!.source}/${item!.source_id}?kind=${item!.kind}`),
    enabled: open && !!item,
  });

  const added = !!item && addedKeys.has(`${item.source}:${item.source_id}`);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent data-testid="mod-detail-dialog" className="max-h-[90vh] overflow-y-auto sm:max-w-3xl">
        {detail.isError ? (
          <div className="py-12 text-center text-sm text-muted-foreground">
            Não foi possível carregar os detalhes deste item agora. Tente novamente em instantes.
          </div>
        ) : !detail.data ? (
          <div className="flex items-center justify-center gap-2 py-16 text-sm text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin text-amber-400" />
            Invocando detalhes do Olimpo…
          </div>
        ) : (
          <div className="grid gap-6 md:grid-cols-2">
            <div className="min-w-0">
              <div className="flex items-start gap-4">
                {detail.data.item.icon_url ? (
                  <img
                    src={detail.data.item.icon_url}
                    alt={`Ícone de ${detail.data.item.title}`}
                    className="h-16 w-16 shrink-0 rounded-xl border border-amber-500/20 object-cover"
                  />
                ) : (
                  <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl border border-amber-500/20 bg-[#181D2A]">
                    <Zap className="h-6 w-6 text-amber-400" />
                  </div>
                )}
                <div className="min-w-0">
                  <DialogTitle className="font-heading text-xl font-bold tracking-tight">{detail.data.item.title}</DialogTitle>
                  <DialogDescription className="mt-1 text-xs text-muted-foreground">
                    {detail.data.item.author || item?.author || "Comunidade"}
                    {detail.data.item.source === "github"
                      ? ` • ${formatCount(detail.data.item.stars)} estrelas`
                      : ` • ${formatCount(detail.data.item.downloads)} downloads`}
                  </DialogDescription>
                </div>
              </div>
              <div className="mt-4 flex flex-wrap gap-1.5">
                {detail.data.item.loaders.slice(0, 4).map((l) => (
                  <Badge key={l} variant="outline" className="border-amber-500/30 capitalize text-amber-400">
                    {l}
                  </Badge>
                ))}
                {detail.data.item.game_versions.slice(0, 3).map((v) => (
                  <Badge key={v} variant="secondary" className="font-mono">
                    {v}
                  </Badge>
                ))}
              </div>
              <p data-testid="mod-detail-description" className="mt-4 max-h-64 overflow-y-auto whitespace-pre-line pr-1 text-sm leading-relaxed text-muted-foreground">
                {detail.data.description || detail.data.item.description || "Sem descrição fornecida pelo autor."}
              </p>
              {detail.data.item.project_url && (
                <a
                  data-testid="mod-detail-project-link"
                  href={detail.data.item.project_url}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-4 inline-flex items-center gap-1.5 text-xs font-medium text-amber-400 hover:text-amber-300"
                >
                  Ver página oficial <ExternalLink className="h-3.5 w-3.5" />
                </a>
              )}
            </div>
            <div className="min-w-0">
              <h3 className="mb-3 font-mono text-[11px] font-semibold uppercase tracking-[0.2em] text-amber-400">
                Arquivos para download
              </h3>
              {detail.data.files.length === 0 ? (
                <p className="text-sm text-muted-foreground">Nenhum arquivo disponível para este item.</p>
              ) : (
                <ul className="max-h-72 space-y-2 overflow-y-auto pr-1">
                  {detail.data.files.map((file) => (
                    <li
                      key={file.file_id}
                      data-testid={`detail-file-${file.file_id}`}
                      className="flex items-center justify-between gap-3 rounded-lg border border-amber-500/15 bg-[#181D2A]/60 p-3"
                    >
                      <div className="min-w-0">
                        <p className="truncate font-mono text-xs text-foreground">{file.filename}</p>
                        <p className="text-[11px] text-muted-foreground">
                          {file.display_name || "—"} • {formatSize(file.size)} • {formatDate(file.date)}
                          {file.release_type !== "release" ? ` • ${file.release_type}` : ""}
                        </p>
                      </div>
                      <a
                        data-testid={`detail-download-${file.file_id}`}
                        href={catalogDownloadUrl(detail.data!.item.source, detail.data!.item.source_id, file.file_id, file.filename)}
                        download
                        className={buttonVariants({ size: "xs" })}
                        onClick={() => toast.success("Download iniciado — confira a pasta de downloads do navegador")}
                      >
                        <Download className="h-3.5 w-3.5" />
                        Baixar
                      </a>
                    </li>
                  ))}
                </ul>
              )}
              <div className="mt-4 flex flex-wrap gap-2">
                <Button
                  size="sm"
                  data-testid="detail-add-library"
                  disabled={added}
                  onClick={() => addToLibrary.mutate({ item: detail.data!.item, file: detail.data!.files[0] ?? null })}
                >
                  <Plus className="h-4 w-4" />
                  {added ? "Na biblioteca" : "Salvar na biblioteca"}
                </Button>
                {detail.data.item.project_url && (
                  <a
                    data-testid="detail-project-link"
                    href={detail.data.item.project_url}
                    target="_blank"
                    rel="noreferrer"
                    className={buttonVariants({ variant: "outline", size: "sm" })}
                  >
                    Página oficial
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                )}
              </div>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

// Re-exported for pages that also want the star/download glyph next to counts.
export { Star as ModStarGlyph };
