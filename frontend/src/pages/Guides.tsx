import { Blocks, Puzzle } from "lucide-react";

const JAVA_STEPS = [
  "Instale o carregador do mod (Forge, Fabric ou NeoForge) na mesma versão do jogo — ou crie uma instância no CurseForge/Modrinth App.",
  "No ZeusLC, abra o mod, escolha a versão que combina com seu carregador e clique em Baixar (.jar).",
  "Mova o .jar para a pasta mods: Windows %appdata%\\.minecraft\\mods (ou a pasta mods da sua instância).",
  "Abra o jogo com o perfil do carregador. Confira dependências (ex.: Fabric API) na página do mod.",
];

const BEDROCK_STEPS = [
  "No ZeusLC, abra o addon e clique em Baixar para receber o arquivo .mcaddon ou .mcpack.",
  "Windows/celular: toque/clique duas vezes no arquivo baixado — o Minecraft Bedrock abre e importa sozinho.",
  "Crie ou edite um mundo, vá em Pacotes de Comportamento e Pacotes de Recursos e ative o addon.",
  "Se o addon pedir, ative Experimentos (ex.: Beta APIs) nas configurações do mundo.",
];

function GuideCard({ id, title, icon: Icon, steps }: { id: string; title: string; icon: typeof Blocks; steps: string[] }) {
  return (
    <section data-testid={`guide-${id}`} className="glass-card p-6">
      <div className="flex items-center gap-3">
        <span className="flex h-10 w-10 items-center justify-center rounded-lg border border-amber-500/30 text-amber-400">
          <Icon className="h-5 w-5" />
        </span>
        <h2 className="font-heading text-xl font-bold tracking-tight">{title}</h2>
      </div>
      <ol className="mt-6 space-y-4">
        {steps.map((s, i) => (
          <li key={i} className="flex gap-4">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-amber-500 font-mono text-xs font-bold text-[#0B0D12]">
              {i + 1}
            </span>
            <p className="text-sm leading-relaxed text-muted-foreground">{s}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}

export default function Guides() {
  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-10 sm:px-8">
      <p className="overline-label">Manual do Olimpo</p>
      <h1 className="mt-2 font-heading text-3xl font-bold tracking-tight sm:text-4xl">Como instalar</h1>
      <p className="mt-2 max-w-xl text-sm text-muted-foreground">Passo a passo rápido para colocar seus downloads para rodar.</p>
      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        <GuideCard id="java" title="Mods no Minecraft Java" icon={Blocks} steps={JAVA_STEPS} />
        <GuideCard id="bedrock" title="Addons no Minecraft Bedrock" icon={Puzzle} steps={BEDROCK_STEPS} />
      </div>
    </div>
  );
}
