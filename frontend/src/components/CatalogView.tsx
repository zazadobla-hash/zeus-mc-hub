import { useState } from "react";
import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { Github, Loader2, PackageOpen, Search, WifiOff } from "lucide-react";
import { apiGet } from "@/lib/api";
import type { CatalogItem, SearchResult, SourcesStatus } from "@/lib/types";
import { ModCard } from "@/components/ModCard";
import { ModDetailDialog } from "@/components/ModDetailDialog";
import { useAddToLibrary, useLibraryIndex } from "@/hooks/useLibrary";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const LOADERS = [
  { value: "all", label: "Todos os carregadores" },
  { value: "forge", label: "Forge" },
  { value: "fabric", label: "Fabric" },
  { value: "neoforge", label: "NeoForge" },
  { value: "quilt", label: "Quilt" },
];

const SORTS = [
  { value: "relevance", label: "Relevância" },
  { value: "downloads", label: "Mais baixados" },
  { value: "follows", label: "Mais curtidos" },
  { value: "updated", label: "Atualizados" },
  { value: "new", label: "Recentes" },
];

interface CatalogViewProps {
  kind: "mod" | "addon";
  title: string;
  subtitle: string;
  searchPlaceholder: string;
}

export function CatalogView({ kind, title, subtitle, searchPlaceholder }: CatalogViewProps) {
  const [input, setInput] = useState("");
  const [query, setQuery] = useState("");
  const [loader, setLoader] = useState("all");
  const [gameVersion, setGameVersion] = useState("all");
  const [sort, setSort] = useState("relevance");
  const [detail, setDetail] = useState<CatalogItem | null>(null);

  const { library, addedKeys } = useLibraryIndex();
  const addToLibrary = useAddToLibrary();
  const sources = useQuery({ queryKey: ["sources"], queryFn: () => apiGet<SourcesStatus>("/sources"), retry: false });
  const gameVersions = useQuery({
    queryKey: ["game-versions"],
    queryFn: () => apiGet<string[]>("/catalog/game-versions"),
    enabled: kind === "mod",
    staleTime: 24 * 60 * 60 * 1000,
  });

  const results = useInfiniteQuery({
    queryKey: ["catalog", kind, query, loader, gameVersion, sort],
    queryFn: ({ pageParam }) => {
      const p = new URLSearchParams({ kind, q: query, sort, offset: String(pageParam), limit: "20" });
      if (loader !== "all") p.set("loader", loader);
      if (gameVersion !== "all") p.set("game_version", gameVersion);
      return apiGet<SearchResult>(`/catalog/search?${p.toString()}`);
    },
    initialPageParam: 0,
    getNextPageParam: (last) => (last.offset + last.hits.length < last.total ? last.offset + last.limit : undefined),
  });

  const hits = results.data?.pages.flatMap((page) => page.hits) ?? [];

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-10 sm:px-8">
      <header className="mb-8">
        <p className="overline-label">Catálogo ZeusLC</p>
        <h1 className="mt-2 font-heading text-3xl font-bold tracking-tight sm:text-4xl">{title}</h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground">{subtitle}</p>
        {kind === "addon" && sources.data && !sources.data.curseforge && (
          <div
            data-testid="addon-fallback-note"
            className="glass-card mt-4 flex items-start gap-3 border-sky-400/25 p-4 text-sm text-muted-foreground"
          >
            <Github className="mt-0.5 h-4 w-4 shrink-0 text-sky-400" />
            <span>
              Sem chave CurseForge configurada: exibindo o catálogo comunitário via GitHub Releases. Tudo continua com
              download real de <span className="font-mono text-amber-400">.mcaddon</span> dentro do launcher.
            </span>
          </div>
        )}
      </header>

      <form
        data-testid="catalog-search-form"
        className="glass-card flex flex-col gap-3 p-4 md:flex-row md:items-center"
        onSubmit={(e) => {
          e.preventDefault();
          setQuery(input.trim());
        }}
      >
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            data-testid="catalog-search-input"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={searchPlaceholder}
            className="pl-9"
          />
        </div>
        {kind === "mod" && (
          <>
            <Select value={loader} onValueChange={(value: string) => setLoader(value)}>
              <SelectTrigger data-testid="catalog-loader-filter" className="md:w-[190px]">
                <SelectValue>{(v: string) => LOADERS.find((l) => l.value === v)?.label ?? "Ordenar"}</SelectValue>
              </SelectTrigger>
              <SelectContent>
                {LOADERS.map((l) => (
                  <SelectItem key={l.value} value={l.value}>
                    {l.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={gameVersion} onValueChange={(value: string) => setGameVersion(value)}>
              <SelectTrigger data-testid="catalog-gameversion-filter" className="md:w-[170px]">
                <SelectValue>{(v: string) => (v === "all" ? "Todas as versões" : v)}</SelectValue>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todas as versões</SelectItem>
                {(gameVersions.data ?? []).map((v) => (
                  <SelectItem key={v} value={v}>
                    {v}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </>
        )}
        <Select value={sort} onValueChange={(value: string) => setSort(value)}>
          <SelectTrigger data-testid="catalog-sort-filter" className="md:w-[190px]">
            <SelectValue>{(v: string) => SORTS.find((s) => s.value === v)?.label ?? "Ordenar"}</SelectValue>
          </SelectTrigger>
          <SelectContent>
            {SORTS.map((s) => (
              <SelectItem key={s.value} value={s.value}>
                {s.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Button type="submit" data-testid="catalog-search-submit" className="animate-bolt-glow">
          <Search className="h-4 w-4" />
          Buscar
        </Button>
      </form>

      <div className="mb-4 mt-6">
        <p data-testid="catalog-results-count" className="font-mono text-xs text-muted-foreground">
          {results.isLoading
            ? "Consultando o Olimpo…"
            : `${results.data?.pages[0]?.total ?? 0} resultados encontrados`}
        </p>
      </div>

      {results.isError ? (
        <div className="glass-card flex flex-col items-center gap-3 p-10 text-center">
          <WifiOff className="h-8 w-8 text-amber-400" />
          <p className="text-sm text-muted-foreground">Não deu para falar com o catálogo agora. Tente de novo em instantes.</p>
          <Button variant="outline" size="sm" data-testid="catalog-retry" onClick={() => results.refetch()}>
            Tentar de novo
          </Button>
        </div>
      ) : results.isLoading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="glass-card h-48 animate-pulse p-4" />
          ))}
        </div>
      ) : hits.length === 0 ? (
        <div data-testid="catalog-empty-state" className="glass-card flex flex-col items-center gap-3 p-10 text-center">
          <PackageOpen className="h-8 w-8 text-amber-400" />
          <p className="text-sm text-muted-foreground">
            Nada encontrado{query ? ` para “${query}”` : ""}. Experimente outros termos ou filtros.
          </p>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {hits.map((item, i) => (
              <ModCard
                key={`${item.source}:${item.source_id}`}
                item={item}
                index={i}
                added={addedKeys.has(`${item.source}:${item.source_id}`)}
                onOpen={setDetail}
                onAdd={(it) => addToLibrary.mutate({ item: it })}
              />
            ))}
          </div>
          {results.hasNextPage && (
            <div className="mt-8 flex justify-center">
              <Button variant="outline" data-testid="catalog-load-more" disabled={results.isFetchingNextPage} onClick={() => results.fetchNextPage()}>
                {results.isFetchingNextPage ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" /> Carregando…
                  </>
                ) : (
                  "Carregar mais"
                )}
              </Button>
            </div>
          )}
        </>
      )}

      <ModDetailDialog item={detail} open={!!detail} onOpenChange={(o) => !o && setDetail(null)} />
      {library.isError && null}
    </div>
  );
}
