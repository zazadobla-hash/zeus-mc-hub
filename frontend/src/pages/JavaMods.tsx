import { CatalogView } from "@/components/CatalogView";

export default function JavaMods() {
  return (
    <CatalogView
      kind="mod"
      title="Mods para Minecraft Java"
      subtitle="Busque entre dezenas de milhares de mods do Modrinth. Filtre por carregador (Forge, Fabric, NeoForge, Quilt) e versão do jogo, e baixe o .jar direto aqui."
      searchPlaceholder="Buscar mods (ex.: sodium, create, jei)…"
    />
  );
}
