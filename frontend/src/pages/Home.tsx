import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { ArrowRight, Blocks, Gamepad2, Puzzle, Zap } from "lucide-react";
import { apiGet } from "@/lib/api";
import type { SearchResult } from "@/lib/types";
import { formatCount } from "@/lib/format";
import { useLibrary } from "@/hooks/useLibrary";
import { LightningCanvas } from "@/components/LightningCanvas";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const HERO_BG =
  "https://images.unsplash.com/photo-1583459094467-e0db130c0dea?crop=entropy&cs=srgb&fm=jpg&q=80&w=1600";
const JAVA_BG = "https://images.unsplash.com/photo-1662531914405-c037eab676b4?crop=entropy&cs=srgb&fm=jpg&q=70&w=900";
const BEDROCK_BG = "https://images.unsplash.com/photo-1656261650870-5c416854f8ba?crop=entropy&cs=srgb&fm=jpg&q=70&w=900";

interface LaunchTarget {
  id: string;
  title: string;
  subtitle: string;
  href: string;
  cta: string;
  bg?: string;
  note: string;
}

const LAUNCHERS: LaunchTarget[] = [
  {
    id: "bedrock",
    title: "Minecraft Bedrock",
    subtitle: "Windows, Xbox app, celular",
    href: "minecraft://",
    cta: "Jogar Bedrock",
    bg: BEDROCK_BG,
    note: "Abrindo o Minecraft Bedrock… se nada acontecer, instale o jogo neste dispositivo.",
  },
  {
    id: "curseforge",
    title: "CurseForge",
    subtitle: "Instâncias e modpacks Java",
    href: "curseforge://",
    cta: "Abrir no CurseForge",
    note: "Abrindo o app do CurseForge… se nada acontecer, instale o CurseForge App.",
  },
  {
    id: "modrinth",
    title: "Modrinth App",
    subtitle: "Perfis Fabric, Forge, NeoForge",
    href: "modrinth://",
    cta: "Abrir no Modrinth",
    note: "Abrindo o Modrinth App… se nada acontecer, instale o Modrinth App.",
  },
];

function useCatalogTotal(kind: string, q = "") {
  return useQuery({
    queryKey: ["catalog-total", kind, q],
    queryFn: () => apiGet<SearchResult>(`/catalog/search?kind=${kind}&limit=1&q=${encodeURIComponent(q)}`),
    retry: false,
    staleTime: 10 * 60 * 1000,
  });
}

export default function Home() {
  const mods = useCatalogTotal("mod");
  const addons = useCatalogTotal("addon");
  const library = useLibrary();
  const libCount = library.isError ? 0 : (library.data?.length ?? 0);

  const stats = [
    { label: "Mods Java", value: mods.isError ? "—" : mods.data ? formatCount(mods.data.total) : "…", testid: "stat-mods-java" },
    { label: "Addons Bedrock", value: addons.isError ? "—" : addons.data ? formatCount(addons.data.total) : "…", testid: "stat-addons-bedrock" },
    { label: "Na sua biblioteca", value: String(libCount), testid: "stat-biblioteca" },
  ];

  return (
    <div className="relative">
      <section className="relative isolate overflow-hidden border-b border-amber-500/15">
        <img src={HERO_BG} alt="" className="absolute inset-0 -z-20 h-full w-full object-cover" />
        <div className="hero-scrim absolute inset-0 -z-10" />
        <LightningCanvas className="pointer-events-none absolute inset-0 -z-10 h-full w-full" />

        <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-8 lg:grid-cols-12 lg:py-20">
          <div className="animate-fade-up lg:col-span-7">
            <p className="overline-label">⚡ Olimpo dos Mods</p>
            <h1 data-testid="hero-title" className="mt-4 font-heading text-4xl font-bold leading-[1.05] tracking-tight text-white sm:text-5xl lg:text-6xl">
              Um só launcher.
              <br />
              <span className="text-gold-gradient">Todo o poder do Minecraft.</span>
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-300">
              Jogue Bedrock, abra suas instâncias do CurseForge e do Modrinth, e baixe mods e addons sem sair do ZeusLC.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to="/mods-java" data-testid="hero-cta-mods" className={cn(buttonVariants({ size: "lg" }), "animate-bolt-glow")}>
                <Blocks className="h-4 w-4" />
                Explorar mods Java
              </Link>
              <Link to="/addons-bedrock" data-testid="hero-cta-addons" className={buttonVariants({ size: "lg", variant: "outline" })}>
                <Puzzle className="h-4 w-4" />
                Addons Bedrock
              </Link>
            </div>
            <dl className="mt-10 grid max-w-lg grid-cols-3 gap-4">
              {stats.map((s) => (
                <div key={s.label} data-testid={s.testid}>
                  <dt className="text-[11px] uppercase tracking-wider text-slate-400">{s.label}</dt>
                  <dd className="mt-1 font-heading text-2xl font-bold text-amber-400 sm:text-3xl">{s.value}</dd>
                </div>
              ))}
            </dl>
          </div>

          <div className="flex flex-col gap-3 lg:col-span-5">
            {LAUNCHERS.map((l, i) => (
              <a
                key={l.id}
                href={l.href}
                data-testid={`launch-${l.id}-button`}
                onClick={() => toast(l.note)}
                style={{ animationDelay: `${0.1 + i * 0.08}s` }}
                className="glass-card animate-fade-up group relative flex items-center gap-4 overflow-hidden p-4 transition-[transform,box-shadow] duration-200 hover:-translate-y-0.5 hover:shadow-[0_0_28px_rgba(245,158,11,0.35)]"
              >
                {l.bg && <img src={l.bg} alt="" className="absolute inset-0 -z-10 h-full w-full object-cover opacity-20 transition-opacity duration-300 group-hover:opacity-35" />}
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-amber-500/30 bg-[#0B0D12]/70 text-amber-400">
                  {l.id === "bedrock" ? <Gamepad2 className="h-6 w-6" /> : <Zap className="h-6 w-6" />}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-heading text-base font-semibold text-white">{l.title}</span>
                  <span className="block text-xs text-slate-400">{l.subtitle}</span>
                </span>
                <span className="flex items-center gap-1 text-xs font-semibold text-amber-400">
                  {l.cta}
                  <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
                </span>
              </a>
            ))}
            <p className="px-1 text-[11px] leading-relaxed text-slate-400">
              Os botões abrem o jogo ou o app instalado no seu dispositivo. Os downloads de mods e addons acontecem aqui
              mesmo, dentro do ZeusLC.
            </p>
          </div>
        </div>
      </section>

      <section className="mx-auto grid max-w-7xl gap-4 px-4 py-12 sm:px-8 md:grid-cols-5">
        <Link
          to="/mods-java"
          data-testid="home-card-mods"
          className="glass-card group relative overflow-hidden p-6 transition-transform duration-200 hover:-translate-y-1 md:col-span-3"
        >
          <img src={JAVA_BG} alt="" className="absolute inset-0 -z-10 h-full w-full object-cover opacity-15" />
          <p className="overline-label">Edição Java</p>
          <h2 className="mt-2 font-heading text-2xl font-bold tracking-tight">Mods Forge, Fabric e NeoForge</h2>
          <p className="mt-2 max-w-md text-sm text-muted-foreground">
            Filtre por carregador e versão do jogo, veja todas as versões e baixe o .jar certo em um clique.
          </p>
          <span className="mt-5 inline-flex items-center gap-1 text-sm font-semibold text-amber-400">
            Abrir catálogo <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
          </span>
        </Link>
        <Link
          to="/addons-bedrock"
          data-testid="home-card-addons"
          className="glass-card group relative overflow-hidden p-6 transition-transform duration-200 hover:-translate-y-1 md:col-span-2"
        >
          <p className="overline-label text-sky-400">Bedrock</p>
          <h2 className="mt-2 font-heading text-2xl font-bold tracking-tight">Addons .mcaddon</h2>
          <p className="mt-2 text-sm text-muted-foreground">Baixe e abra o arquivo: o Minecraft importa sozinho.</p>
          <span className="mt-5 inline-flex items-center gap-1 text-sm font-semibold text-amber-400">
            Ver addons <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
          </span>
        </Link>
      </section>
    </div>
  );
}
