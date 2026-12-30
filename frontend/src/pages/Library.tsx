import { useState } from "react";
import { Link } from "react-router-dom";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { CheckCircle2, Clock, Download, LibraryBig, Trash2, Zap } from "lucide-react";
import { apiDelete, apiPatch } from "@/lib/api";
import type { CatalogItem, LibraryItem } from "@/lib/types";
import { catalogDownloadUrl } from "@/lib/catalog";
import { formatDate } from "@/lib/format";
import { useLibrary } from "@/hooks/useLibrary";
import { ModDetailDialog } from "@/components/ModDetailDialog";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";

const KIND_LABELS: Record<string, string> = { mod: "Mod Java", modpack: "Modpack", addon: "Addon Bedrock" };

function toCatalogItem(i: LibraryItem): CatalogItem {
  return {
    source: i.source,
    source_id: i.source_id,
    slug: i.slug,
    title: i.title,
    description: "",
    author: "",
    icon_url: i.icon_url,
    downloads: 0,
    stars: 0,
    loaders: i.loaders,
    game_versions: [],
    kind: i.kind,
    updated_at: null,
    project_url: i.project_url,
  };
}

export default function Library() {
  const queryClient = useQueryClient();
  const library = useLibrary();
  const [filter, setFilter] = useState("all");
  const [detail, setDetail] = useState<CatalogItem | null>(null);

  const setStatus = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) => apiPatch<LibraryItem>(`/library/${id}`, { status }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["library"] }),
    onError: () => toast.error("Não foi possível atualizar o status"),
  });
  const remove = useMutation({
    mutationFn: (id: string) => apiDelete<void>(`/library/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["library"] });
      toast.success("Removido da biblioteca");
    },
    onError: () => toast.error("Não foi possível remover"),
  });

  const items = library.isError ? [] : (library.data ?? []);
  const visible = items.filter((i) => filter === "all" || (filter === "addon" ? i.kind === "addon" : i.kind !== "addon"));
  const downloaded = items.filter((i) => i.status === "baixado").length;

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-10 sm:px-8">
      <header className="mb-8 flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="overline-label">Seu arsenal</p>
          <h1 className="mt-2 font-heading text-3xl font-bold tracking-tight sm:text-4xl">Minha Biblioteca</h1>
          <p className="mt-2 max-w-xl text-sm text-muted-foreground">Mods e addons que você salvou. Baixe de novo quando quiser e acompanhe o que já instalou.</p>
        </div>
        <dl className="flex gap-8">
          <div data-testid="library-stat-total">
            <dt className="text-[11px] uppercase tracking-wider text-muted-foreground">Salvos</dt>
            <dd className="font-heading text-3xl font-bold text-amber-400">{items.length}</dd>
          </div>
          <div data-testid="library-stat-downloaded">
            <dt className="text-[11px] uppercase tracking-wider text-muted-foreground">Baixados</dt>
            <dd className="font-heading text-3xl font-bold text-emerald-400">{downloaded}</dd>
          </div>
        </dl>
      </header>

      <Tabs value={filter} onValueChange={(v) => setFilter(String(v))} className="mb-6">
        <TabsList>
          <TabsTrigger value="all" data-testid="library-filter-all">Tudo</TabsTrigger>
          <TabsTrigger value="java" data-testid="library-filter-java">Mods Java</TabsTrigger>
          <TabsTrigger value="addon" data-testid="library-filter-addon">Addons Bedrock</TabsTrigger>
        </TabsList>
      </Tabs>

      {library.isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="glass-card h-20 animate-pulse" />
          ))}
        </div>
      ) : visible.length === 0 ? (
        <div data-testid="library-empty-state" className="glass-card flex flex-col items-start gap-4 p-10">
          <LibraryBig className="h-9 w-9 text-amber-400" />
          <div>
            <p className="font-heading text-lg font-semibold">Seu baú está vazio</p>
            <p className="mt-1 text-sm text-muted-foreground">Salve mods e addons pelos catálogos para encontrá-los aqui.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link to="/mods-java" data-testid="library-empty-go-mods" className={buttonVariants({ size: "sm" })}>Explorar mods Java</Link>
            <Link to="/addons-bedrock" data-testid="library-empty-go-addons" className={buttonVariants({ size: "sm", variant: "outline" })}>Explorar addons Bedrock</Link>
          </div>
        </div>
      ) : (
        <ul className="space-y-3">
          {visible.map((item) => (
            <li
              key={item.id}
              data-testid={`library-item-${item.slug}`}
              className="glass-card animate-fade-up flex flex-col gap-4 p-4 sm:flex-row sm:items-center"
            >
              <div className="flex min-w-0 flex-1 items-center gap-3">
                {item.icon_url ? (
                  <img src={item.icon_url} alt={`Ícone de ${item.title}`} className="h-11 w-11 shrink-0 rounded-lg border border-amber-500/20 object-cover" />
                ) : (
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-amber-500/20 bg-[#181D2A]">
                    <Zap className="h-5 w-5 text-amber-400" />
                  </div>
                )}
                <div className="min-w-0">
                  <p className="truncate font-heading text-sm font-semibold">{item.title}</p>
                  <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
                    <Badge variant="outline" className="border-amber-500/30 text-amber-400">{KIND_LABELS[item.kind] ?? item.kind}</Badge>
                    <span className="capitalize">{item.source}</span>
                    <span>• salvo em {formatDate(item.created_at)}</span>
                  </div>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  data-testid={`library-status-toggle-${item.slug}`}
                  onClick={() => setStatus.mutate({ id: item.id, status: item.status === "baixado" ? "pendente" : "baixado" })}
                  className={
                    item.status === "baixado"
                      ? "flex items-center gap-1.5 rounded-full border border-emerald-400/30 bg-emerald-400/10 px-3 py-1 text-xs font-semibold text-emerald-400 transition-colors hover:bg-emerald-400/20"
                      : "flex items-center gap-1.5 rounded-full border border-amber-400/30 bg-amber-400/10 px-3 py-1 text-xs font-semibold text-amber-400 transition-colors hover:bg-amber-400/20"
                  }
                >
                  {item.status === "baixado" ? <CheckCircle2 className="h-3.5 w-3.5" /> : <Clock className="h-3.5 w-3.5" />}
                  {item.status === "baixado" ? "Baixado" : "Pendente"}
                </button>
                {item.latest_file_id ? (
                  <a
                    data-testid={`library-download-${item.slug}`}
                    href={catalogDownloadUrl(item.source, item.source_id, item.latest_file_id, item.latest_filename)}
                    download
                    className={buttonVariants({ size: "sm" })}
                    onClick={() => {
                      setStatus.mutate({ id: item.id, status: "baixado" });
                      toast.success("Download iniciado");
                    }}
                  >
                    <Download className="h-4 w-4" />
                    Baixar
                  </a>
                ) : null}
                <Button size="sm" variant="outline" data-testid={`library-versions-${item.slug}`} onClick={() => setDetail(toCatalogItem(item))}>
                  Versões
                </Button>
                <Button
                  size="icon-sm"
                  variant="ghost"
                  aria-label={`Remover ${item.title}`}
                  data-testid={`library-remove-${item.slug}`}
                  onClick={() => remove.mutate(item.id)}
                >
                  <Trash2 className="h-4 w-4 text-red-400" />
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <ModDetailDialog item={detail} open={!!detail} onOpenChange={(o) => !o && setDetail(null)} />
    </div>
  );
}
