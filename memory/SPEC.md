# ZeusLC — SPEC

Web launcher hub for Minecraft (pt-BR UI, dark gold/lightning theme). No login.

## Features
- Home: launch deep-links — `minecraft://` (Bedrock), `curseforge://`, `modrinth://` (opens installed apps); live catalog stats.
- Mods Java (`/mods-java`): Modrinth search (loader, game version, sort, pagination), detail dialog with versions + real .jar download.
- Addons Bedrock (`/addons-bedrock`): GitHub Releases catalog (repos with .mcaddon/.mcpack assets) — Modrinth has no Bedrock content.
  If `CURSEFORGE_API_KEY` is set, addons switch to CurseForge (gameId 78022, classId 4984) automatically.
- Minha Biblioteca (`/biblioteca`): saved items, status pendente/baixado toggle, re-download, remove.
- Guias (`/guias`): install steps.

## API (all under /api)
- GET /sources → {modrinth, curseforge, github}
- GET /catalog/game-versions → string[]
- GET /catalog/search?kind=mod|modpack|addon&q&loader&game_version&sort&offset&limit&source=auto|modrinth|curseforge|github → SearchResult
- GET /catalog/item/{source}/{source_id:path}?kind → CatalogDetail (files)
- GET /catalog/download/{source}/{source_id:path}/{file_id}?filename → streamed file
- GET/POST /library, PATCH /library/{id} {status}, DELETE /library/{id}

## Data
- `library`: {id, source, source_id (unique pair), kind, slug, title, icon_url, loaders, latest_filename, latest_file_id, project_url, status, created_at, updated_at}
- `catalog_cache`: search cache with TTL (10 min).

No seed data. No auth.
