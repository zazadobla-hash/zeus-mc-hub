import { Download, Plus, Star, Zap } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatCount } from "@/lib/format";
import type { CatalogItem } from "@/lib/types";

interface ModCardProps {
  item: CatalogItem;
  index?: number;
  added?: boolean;
  onOpen: (item: CatalogItem) => void;
  onAdd?: (item: CatalogItem) => void;
}

const KIND_LABELS: Record<string, string> = { mod: "Mod Java", modpack: "Modpack", addon: "Addon Bedrock" };

export function ModCard({ item, index = 0, added = false, onOpen, onAdd }: ModCardProps) {
  const loaders = item.loaders.filter((l) => l !== "vanilla").slice(0, 3);
  return (
    <article
      data-testid={`mod-card-${item.slug}`}
      style={{ animationDelay: `${Math.min(index, 11) * 0.05}s` }}
      className="glass-card animate-fade-up flex flex-col gap-3 p-4 transition-transform duration-200 ease-out hover:-translate-y-1"
    >
      <div className="flex items-start gap-3">
        {item.icon_url ? (
          <img
            src={item.icon_url}
            alt={`Ícone de ${item.title}`}
            className="h-11 w-11 shrink-0 rounded-lg border border-amber-500/20 object-cover"
            loading="lazy"
          />
        ) : (
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-amber-500/20 bg-[#181D2A]">
            <Zap className="h-5 w-5 text-amber-400" />
          </div>
        )}
        <div className="min-w-0">
          <button
            type="button"
            data-testid={`mod-detail-open-${item.slug}`}
            onClick={() => onOpen(item)}
            className="block w-full truncate text-left font-heading text-sm font-semibold text-foreground transition-colors hover:text-amber-400"
          >
            {item.title}
          </button>
          <p className="truncate text-xs text-muted-foreground">{item.author || KIND_LABELS[item.kind] || item.source}</p>
        </div>
      </div>
      <p className="line-clamp-2 min-h-10 text-sm leading-relaxed text-muted-foreground">{item.description}</p>
      <div className="flex flex-wrap gap-1.5">
        {KIND_LABELS[item.kind] && (
          <Badge variant="outline" className="border-amber-500/30 text-amber-400">
            {KIND_LABELS[item.kind]}
          </Badge>
        )}
        {loaders.map((l) => (
          <Badge key={l} variant="secondary" className="capitalize">
            {l}
          </Badge>
        ))}
      </div>
      <div className="mt-auto flex items-center justify-between gap-2 pt-1">
        <span className="flex items-center gap-1.5 font-mono text-xs text-muted-foreground">
          {item.source === "github" ? (
            <>
              <Star className="h-3.5 w-3.5 text-amber-400" />
              {formatCount(item.stars)}
            </>
          ) : (
            <>
              <Download className="h-3.5 w-3.5 text-amber-400" />
              {formatCount(item.downloads)}
            </>
          )}
        </span>
        <div className="flex gap-2">
          {onAdd && (
            <Button size="xs" variant="outline" data-testid={`library-add-${item.slug}`} disabled={added} onClick={() => onAdd(item)}>
              <Plus className="h-3.5 w-3.5" />
              {added ? "Salvo" : "Salvar"}
            </Button>
          )}
          <Button size="xs" data-testid={`mod-card-details-${item.slug}`} onClick={() => onOpen(item)}>
            Detalhes
          </Button>
        </div>
      </div>
    </article>
  );
}
