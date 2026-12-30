import { CatalogView } from "@/components/CatalogView";

export default function BedrockAddons() {
  return (
    <CatalogView
      kind="addon"
      title="Addons para Minecraft Bedrock"
      subtitle="Addons e pacotes .mcaddon / .mcpack para Windows, celular e consoles. Baixe aqui e abra o arquivo: o Minecraft Bedrock importa automaticamente."
      searchPlaceholder="Buscar addons (ex.: furniture, guns, mobs)…"
    />
  );
}
