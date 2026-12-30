import { Link, NavLink, Outlet } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Blocks, BookOpen, Home, LibraryBig, Puzzle, Zap } from "lucide-react";
import { apiGet } from "@/lib/api";
import type { SourcesStatus } from "@/lib/types";
import { Toaster } from "@/components/ui/sonner";
import { cn } from "@/lib/utils";

const NAV = [
  { to: "/", label: "Início", icon: Home, testid: "nav-link-inicio", end: true },
  { to: "/mods-java", label: "Mods Java", icon: Blocks, testid: "nav-link-mods-java", end: false },
  { to: "/addons-bedrock", label: "Addons Bedrock", icon: Puzzle, testid: "nav-link-addons-bedrock", end: false },
  { to: "/biblioteca", label: "Minha Biblioteca", icon: LibraryBig, testid: "nav-link-biblioteca", end: false },
  { to: "/guias", label: "Guias", icon: BookOpen, testid: "nav-link-guias", end: false },
];

function SourceDot({ ok, label, testid, hint }: { ok: boolean; label: string; testid: string; hint: string }) {
  return (
    <div data-testid={testid} className="flex items-center justify-between text-xs">
      <span className="text-muted-foreground">{label}</span>
      <span className={cn("flex items-center gap-1.5 font-mono text-[10px]", ok ? "text-emerald-400" : "text-amber-400")}>
        {hint}
        <span className={cn("h-1.5 w-1.5 rounded-full", ok ? "bg-emerald-400" : "bg-amber-400")} />
      </span>
    </div>
  );
}

function Brand() {
  return (
    <span className="flex items-center gap-3">
      <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-gradient-to-b from-amber-400 to-amber-600 text-[#0B0D12] shadow-[0_0_20px_rgba(245,158,11,0.35)]">
        <Zap className="h-5 w-5" strokeWidth={2.5} />
      </span>
      <span>
        <span className="block font-heading text-lg font-bold tracking-tight text-foreground">ZeusLC</span>
        <span className="block font-mono text-[10px] uppercase tracking-[0.2em] text-amber-400/80">Minecraft Launcher</span>
      </span>
    </span>
  );
}

export default function AppShell() {
  const sources = useQuery({
    queryKey: ["sources"],
    queryFn: () => apiGet<SourcesStatus>("/sources"),
    retry: false,
    refetchOnWindowFocus: false,
  });

  return (
    <div className="min-h-svh bg-background text-foreground">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-60 flex-col border-r border-amber-500/15 bg-[#080A0E] px-4 py-6 lg:flex">
        <Link to="/" data-testid="sidebar-logo" className="mb-8">
          <Brand />
        </Link>
        <nav className="flex flex-col gap-1" aria-label="Navegação principal">
          {NAV.map(({ to, label, icon: Icon, testid, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              data-testid={testid}
              className={({ isActive }) =>
                cn(
                  "flex items-center gap-3 rounded-lg border border-transparent px-3 py-2 text-sm transition-colors",
                  isActive
                    ? "border-amber-500/25 bg-amber-500/10 font-semibold text-amber-400"
                    : "text-muted-foreground hover:bg-white/5 hover:text-foreground",
                )
              }
            >
              <Icon className="h-4 w-4" />
              {label}
            </NavLink>
          ))}
        </nav>
        <div className="mt-auto space-y-2 rounded-lg border border-amber-500/15 bg-[#121620]/70 p-3">
          <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.2em] text-amber-400/80">Fontes de catálogo</p>
          <SourceDot label="Modrinth" testid="source-status-modrinth" ok={sources.data?.modrinth ?? false} hint={sources.data ? "on" : "…"} />
          <SourceDot label="GitHub Releases" testid="source-status-github" ok={sources.data?.github ?? false} hint={sources.data ? "on" : "…"} />
          <SourceDot
            label="CurseForge"
            testid="source-status-curseforge"
            ok={sources.data?.curseforge ?? false}
            hint={sources.data ? (sources.data.curseforge ? "on" : "sem chave") : "…"}
          />
        </div>
      </aside>

      <header className="sticky top-0 z-40 flex items-center gap-4 border-b border-amber-500/15 bg-[#0B0D12]/90 px-4 py-3 backdrop-blur lg:hidden">
        <Link to="/" data-testid="mobile-logo">
          <span className="flex h-8 w-8 items-center justify-center rounded-md bg-gradient-to-b from-amber-400 to-amber-600 text-[#0B0D12]">
            <Zap className="h-4 w-4" strokeWidth={2.5} />
          </span>
        </Link>
        <nav className="flex flex-1 gap-1 overflow-x-auto" aria-label="Navegação principal">
          {NAV.map(({ to, label, testid, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              data-testid={testid}
              className={({ isActive }) =>
                cn(
                  "whitespace-nowrap rounded-md px-3 py-1.5 text-xs transition-colors",
                  isActive ? "bg-amber-500/10 font-semibold text-amber-400" : "text-muted-foreground hover:text-foreground",
                )
              }
            >
              {label}
            </NavLink>
          ))}
        </nav>
      </header>

      <main className="flex min-h-svh flex-col lg:pl-60">
        <div className="flex-1">
          <Outlet />
        </div>
        <footer className="border-t border-amber-500/10 px-4 py-6 text-xs text-muted-foreground sm:px-8">
          ZeusLC é um hub de fãs, sem vínculo com a Mojang Studios ou a Microsoft. Mods e addons pertencem aos seus
          respectivos autores.
        </footer>
      </main>

      <Toaster richColors />
    </div>
  );
}
