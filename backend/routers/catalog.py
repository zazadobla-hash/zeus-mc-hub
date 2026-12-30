"""Unified catalog: search + detail + download over Modrinth, GitHub and (optional) CurseForge."""

import json
import logging
import re
import time
from datetime import datetime, timedelta, timezone
from urllib.parse import urlparse

import httpx
from fastapi import APIRouter, HTTPException, Query
from fastapi.responses import StreamingResponse

from lib import external
from lib.db import db
from models.catalog import CatalogDetail, CatalogFile, CatalogItem, SearchResult, SourcesStatus

router = APIRouter()
logger = logging.getLogger(__name__)

MODRINTH_LOADERS = {
    "forge", "fabric", "neoforge", "quilt", "liteloader", "modloader",
    "rift", "datapack", "optifine", "vanilla",
}

ALLOWED_DOWNLOAD_HOSTS = {
    "cdn.modrinth.com",
    "edge.forgecdn.net",
    "media.forgecdn.net",
    "mediafilez.forgecdn.net",
}

_TAG_RE = re.compile(r"<[^>]+>")
_MD_IMG_RE = re.compile(r"!\[[^\]]*\]\([^)]*\)")
_MD_LINK_RE = re.compile(r"\[([^\]]*)\]\([^)]*\)")

_versions_cache: dict = {"at": 0.0, "data": []}


def _parse_dt(value) -> datetime | None:
    if not value:
        return None
    try:
        return datetime.fromisoformat(str(value).replace("Z", "+00:00"))
    except ValueError:
        return None


def strip_html(text: str) -> str:
    return re.sub(r"\s+", " ", _TAG_RE.sub(" ", text or "")).strip()


def clean_markdown(text: str) -> str:
    text = _MD_IMG_RE.sub("", text or "")
    text = _MD_LINK_RE.sub(r"\1", text)
    return text.strip()


# ---------------------------------------------------------------- cache helpers
def _cache_key(params: dict) -> str:
    return json.dumps(params, sort_keys=True, ensure_ascii=False)


async def _cache_get(key: str) -> SearchResult | None:
    try:
        doc = await db.catalog_cache.find_one({"key": key, "expires_at": {"$gt": datetime.now(timezone.utc)}})
    except Exception:
        return None
    if not doc:
        return None
    try:
        return SearchResult.model_validate(doc["payload"])
    except Exception:
        return None


async def _cache_put(key: str, result: SearchResult, ttl: int = 600) -> None:
    try:
        await db.catalog_cache.replace_one(
            {"key": key},
            {"key": key, "payload": result.model_dump(mode="json"), "expires_at": datetime.now(timezone.utc) + timedelta(seconds=ttl)},
            upsert=True,
        )
    except Exception:
        pass  # cache is best-effort; never break a search over it


# ---------------------------------------------------------------------- Modrinth
def _modrinth_item_from_hit(hit: dict, kind: str) -> CatalogItem:
    cats = hit.get("display_categories") or hit.get("categories") or []
    loaders = sorted({c for c in cats if c in MODRINTH_LOADERS})
    base = "modpack" if kind == "modpack" else "mod"
    return CatalogItem(
        source="modrinth",
        source_id=str(hit.get("project_id") or ""),
        slug=hit.get("slug") or str(hit.get("project_id") or ""),
        title=hit.get("title") or "Sem título",
        description=hit.get("description") or "",
        author=hit.get("author") or "",
        icon_url=hit.get("icon_url") or None,
        downloads=int(hit.get("downloads") or 0),
        stars=int(hit.get("follows") or 0),
        loaders=loaders,
        game_versions=[str(v) for v in hit.get("versions") or []],
        kind=kind,
        updated_at=_parse_dt(hit.get("date_modified")),
        project_url=f"https://modrinth.com/{base}/{hit.get('slug')}",
    )


def _modrinth_facets(kind: str, loader: str, game_version: str) -> str:
    project_type = "modpack" if kind == "modpack" else "mod"
    facets = [[f"project_type:{project_type}"]]
    if loader:
        facets.append([f"categories:{loader}"])
    if game_version:
        facets.append([f"versions:{game_version}"])
    return json.dumps(facets)


async def _search_modrinth(kind: str, q: str, loader: str, game_version: str, sort: str, offset: int, limit: int) -> SearchResult:
    params = {
        "query": q or "",
        "limit": limit,
        "offset": offset,
        "index": sort if sort in ("relevance", "downloads", "follows", "new", "updated") else "relevance",
        "facets": _modrinth_facets(kind, loader, game_version),
    }
    async with external.client() as http:
        r = await http.get(f"{external.MODRINTH_BASE}/search", params=params)
        r.raise_for_status()
        data = r.json()
    hits = [_modrinth_item_from_hit(h, kind) for h in data.get("hits") or []]
    return SearchResult(hits=hits, total=int(data.get("total_hits") or 0), offset=offset, limit=limit)


async def _item_modrinth(source_id: str, kind: str) -> CatalogDetail:
    async with external.client() as http:
        r = await http.get(f"{external.MODRINTH_BASE}/project/{source_id}")
        if r.status_code == 404:
            raise HTTPException(status_code=404, detail="Projeto não encontrado no Modrinth")
        r.raise_for_status()
        project = r.json()
        r2 = await http.get(f"{external.MODRINTH_BASE}/project/{source_id}/version")
        r2.raise_for_status()
        versions = r2.json()

    item = CatalogItem(
        source="modrinth",
        source_id=str(project.get("id") or source_id),
        slug=project.get("slug") or source_id,
        title=project.get("title") or "Sem título",
        description=project.get("description") or "",
        author=project.get("author") or "",
        icon_url=project.get("icon_url") or None,
        downloads=int(project.get("downloads") or 0),
        stars=int(project.get("follows") or 0),
        loaders=[str(l) for l in project.get("loaders") or []],
        game_versions=[str(v) for v in project.get("game_versions") or []],
        kind=kind,
        updated_at=_parse_dt(project.get("updated")),
        project_url=f"https://modrinth.com/project/{project.get('id') or source_id}",
    )
    files: list[CatalogFile] = []
    for version in versions:
        vfiles = version.get("files") or []
        if not vfiles:
            continue
        primary = next((f for f in vfiles if f.get("primary")), vfiles[0])
        files.append(
            CatalogFile(
                file_id=str(version.get("id")),
                filename=primary.get("filename") or "arquivo",
                display_name=version.get("version_number") or "",
                size=int(primary.get("size") or 0),
                game_versions=[str(g) for g in version.get("game_versions") or []],
                loaders=[str(l) for l in version.get("loaders") or []],
                release_type=version.get("version_type") or "release",
                date=_parse_dt(version.get("date_published")),
                direct_url=primary.get("url"),
            )
        )
    files.sort(key=lambda f: f.date or datetime.min.replace(tzinfo=timezone.utc), reverse=True)
    return CatalogDetail(item=item, description=clean_markdown(project.get("body") or "")[:2400], files=files[:60])


# ------------------------------------------------------------------------ GitHub
def _github_item_from_repo(repo: dict) -> CatalogItem:
    owner = repo.get("owner") or {}
    full_name = repo.get("full_name") or ""
    return CatalogItem(
        source="github",
        source_id=full_name,
        slug=full_name.split("/")[-1].lower(),
        title=repo.get("name") or full_name,
        description=repo.get("description") or "Addon de Minecraft Bedrock (catálogo comunitário)",
        author=owner.get("login") or "",
        icon_url=owner.get("avatar_url"),
        downloads=0,
        stars=int(repo.get("stargazers_count") or 0),
        loaders=["bedrock"],
        game_versions=[],
        kind="addon",
        updated_at=_parse_dt(repo.get("pushed_at")),
        project_url=repo.get("html_url"),
    )


async def _search_github(q: str, sort: str, offset: int, limit: int) -> SearchResult:
    gh_sort = {"downloads": "stars", "follows": "stars", "updated": "updated", "new": "updated"}.get(sort)
    query = f"{q} mcaddon fork:false".strip() if q else "mcaddon bedrock addon fork:false"
    params: dict = {"q": query, "per_page": limit, "page": offset // limit + 1}
    if gh_sort:
        params["sort"] = gh_sort
    async with external.client() as http:
        r = await http.get(f"{external.GITHUB_API}/search/repositories", params=params)
        if r.status_code in (403, 429):
            raise HTTPException(status_code=503, detail="Limite temporário do GitHub atingido — tente de novo em instantes")
        if r.status_code == 422:
            return SearchResult(hits=[], total=0, offset=offset, limit=limit)
        r.raise_for_status()
        data = r.json()
    hits = [_github_item_from_repo(repo) for repo in data.get("items") or []]
    return SearchResult(hits=hits, total=int(data.get("total_count") or 0), offset=offset, limit=limit)


async def _item_github(source_id: str) -> CatalogDetail:
    async with external.client() as http:
        r = await http.get(f"{external.GITHUB_API}/repos/{source_id}")
        if r.status_code == 404:
            raise HTTPException(status_code=404, detail="Repositório não encontrado no GitHub")
        r.raise_for_status()
        repo = r.json()
        r2 = await http.get(f"{external.GITHUB_API}/repos/{source_id}/releases", params={"per_page": 20})
        r2.raise_for_status()
        releases = r2.json() or []

    item = _github_item_from_repo(repo)
    files: list[CatalogFile] = []
    for release in releases:
        for asset in release.get("assets") or []:
            name = asset.get("name") or ""
            if not name.lower().endswith((".mcaddon", ".mcpack", ".zip")):
                continue
            files.append(
                CatalogFile(
                    file_id=str(asset.get("id")),
                    filename=name,
                    display_name=release.get("tag_name") or release.get("name") or "",
                    size=int(asset.get("size") or 0),
                    game_versions=[],
                    loaders=["bedrock"],
                    release_type="beta" if release.get("prerelease") else "release",
                    date=_parse_dt(asset.get("updated_at") or release.get("published_at")),
                    direct_url=asset.get("browser_download_url"),
                )
            )
    description = repo.get("description") or ""
    return CatalogDetail(item=item, description=description[:2400], files=files[:60])


# --------------------------------------------------------------------- CurseForge
def _cf_get_params_base(kind: str) -> dict:
    if kind == "addon":
        return {"gameId": external.CF_BEDROCK_GAME_ID, "classId": external.CF_BEDROCK_ADDONS_CLASS}
    if kind == "modpack":
        return {"gameId": external.CF_JAVA_GAME_ID, "classId": external.CF_JAVA_MODPACKS_CLASS}
    return {"gameId": external.CF_JAVA_GAME_ID, "classId": external.CF_JAVA_MODS_CLASS}


async def _cf_get(path: str, params: dict | None = None) -> dict:
    key = external.curseforge_key()
    if not key:
        raise HTTPException(status_code=503, detail="CurseForge sem chave de API configurada")
    async with external.client() as http:
        r = await http.get(f"{external.CURSEFORGE_API}{path}", params=params, headers={"x-api-key": key})
        if r.status_code == 404:
            raise HTTPException(status_code=404, detail="Não encontrado no CurseForge")
        if r.status_code in (401, 403):
            raise HTTPException(status_code=503, detail="CurseForge rejeitou a chave de API")
        if r.status_code == 429:
            raise HTTPException(status_code=503, detail="CurseForge com limite de requisições — tente em instantes")
        r.raise_for_status()
        return r.json()


def _cf_item_from_mod(mod: dict, kind: str) -> CatalogItem:
    cats = [(c.get("name") or "").lower() for c in mod.get("categories") or []]
    loaders = sorted({c for c in cats if c in MODRINTH_LOADERS})
    logo = mod.get("logo") or {}
    authors = mod.get("authors") or [{}]
    return CatalogItem(
        source="curseforge",
        source_id=str(mod.get("id") or ""),
        slug=mod.get("slug") or str(mod.get("id") or ""),
        title=mod.get("name") or "Sem título",
        description=mod.get("summary") or "",
        author=authors[0].get("name") or "",
        icon_url=logo.get("thumbnailUrl") or logo.get("url"),
        downloads=int(mod.get("downloadCount") or 0),
        stars=0,
        loaders=loaders,
        game_versions=[],
        kind=kind,
        updated_at=_parse_dt(mod.get("dateModified")),
        project_url=(mod.get("links") or {}).get("websiteUrl"),
    )


async def _search_curseforge(kind: str, q: str, loader: str, game_version: str, sort: str, offset: int, limit: int) -> SearchResult:
    params = _cf_get_params_base(kind)
    params.update({"index": offset, "pageSize": limit})
    if q:
        params["searchFilter"] = q
    if game_version:
        params["gameVersion"] = game_version
    if loader and kind == "mod" and loader in external.CF_LOADER_IDS:
        params["modLoaderType"] = external.CF_LOADER_IDS[loader]
    if sort in external.CF_SORT_FIELDS:
        params["sortField"] = external.CF_SORT_FIELDS[sort]
        params["sortOrder"] = "desc"
    data = await _cf_get("/v1/mods/search", params)
    hits = [_cf_item_from_mod(m, kind) for m in data.get("data") or []]
    total = int((data.get("pagination") or {}).get("totalCount") or len(hits))
    return SearchResult(hits=hits, total=total, offset=offset, limit=limit)


async def _item_curseforge(source_id: str, kind: str) -> CatalogDetail:
    mod = (await _cf_get(f"/v1/mods/{source_id}")).get("data") or {}
    files_data = (await _cf_get(f"/v1/mods/{source_id}/files", {"pageSize": 50})).get("data") or []
    item = _cf_item_from_mod(mod, kind)
    files = [
        CatalogFile(
            file_id=str(f.get("id")),
            filename=f.get("fileName") or "arquivo",
            display_name=f.get("displayName") or "",
            size=int(f.get("fileLength") or 0),
            game_versions=[str(g) for g in f.get("gameVersions") or []],
            loaders=item.loaders,
            release_type=external.CF_RELEASE_TYPES.get(f.get("releaseType"), "release"),
            date=_parse_dt(f.get("fileDate")),
            direct_url=None,  # resolved (and streamed with the key) at download time
        )
        for f in files_data
        if f.get("isAvailable", True)
    ]
    return CatalogDetail(item=item, description=strip_html(mod.get("description") or item.description)[:2400], files=files)


# ---------------------------------------------------------------------- endpoints
@router.get("/sources", response_model=SourcesStatus)
async def sources_status():
    return SourcesStatus(modrinth=True, curseforge=bool(external.curseforge_key()), github=True)


@router.get("/catalog/game-versions", response_model=list[str])
async def game_versions():
    now = time.time()
    if not _versions_cache["data"] or now - _versions_cache["at"] > 86400:
        try:
            async with external.client() as http:
                r = await http.get(f"{external.MODRINTH_BASE}/tag/game_versions")
                r.raise_for_status()
                tags = r.json()
            _versions_cache["data"] = [t["version"] for t in tags if t.get("type") == "release"][:60]
            _versions_cache["at"] = now
        except Exception:
            if not _versions_cache["data"]:
                return []
    return _versions_cache["data"]


@router.get("/catalog/search", response_model=SearchResult)
async def search_catalog(
    kind: str = Query("mod", pattern="^(mod|modpack|addon)$"),
    q: str = Query("", max_length=120),
    loader: str = Query("", max_length=30),
    game_version: str = Query("", max_length=20),
    sort: str = Query("relevance", pattern="^(relevance|downloads|follows|new|updated)$"),
    offset: int = Query(0, ge=0),
    limit: int = Query(20, ge=1, le=50),
    source: str = Query("auto", pattern="^(auto|modrinth|curseforge|github)$"),
):
    if source == "auto":
        source = "curseforge" if (kind == "addon" and external.curseforge_key()) else ("modrinth" if kind != "addon" else "github")
    key = _cache_key({"kind": kind, "q": q, "loader": loader, "game_version": game_version, "sort": sort, "offset": offset, "limit": limit, "source": source})
    cached = await _cache_get(key)
    if cached:
        return cached
    try:
        if source == "curseforge":
            result = await _search_curseforge(kind, q, loader, game_version, sort, offset, limit)
        elif source == "github":
            result = await _search_github(q, sort, offset, limit)
        else:
            result = await _search_modrinth(kind, q, loader, game_version, sort, offset, limit)
    except HTTPException:
        raise
    except httpx.HTTPStatusError as exc:
        logger.warning("catalog search upstream %s: %s", source, exc.response.status_code)
        raise HTTPException(status_code=502, detail="Catálogo externo indisponível no momento")
    except httpx.HTTPError:
        raise HTTPException(status_code=502, detail="Falha de rede ao consultar o catálogo")
    await _cache_put(key, result)
    return result


@router.get("/catalog/item/{source}/{source_id:path}", response_model=CatalogDetail)
async def catalog_item(
    source: str,
    source_id: str,
    kind: str = Query("mod", pattern="^(mod|modpack|addon)$"),
):
    source_id = source_id.strip()[:300]
    try:
        if source == "modrinth":
            return await _item_modrinth(source_id, kind)
        if source == "github":
            return await _item_github(source_id)
        if source == "curseforge":
            return await _item_curseforge(source_id, kind)
    except HTTPException:
        raise
    except httpx.HTTPStatusError as exc:
        if exc.response.status_code == 404:
            raise HTTPException(status_code=404, detail="Item não encontrado no provedor")
        logger.warning("catalog item upstream %s: %s", source, exc.response.status_code)
        raise HTTPException(status_code=502, detail="Catálogo externo indisponível no momento")
    except httpx.HTTPError:
        raise HTTPException(status_code=502, detail="Falha de rede ao consultar o catálogo")
    raise HTTPException(status_code=400, detail="Fonte desconhecida")


def _safe_filename(name: str) -> str:
    cleaned = re.sub(r"[^A-Za-z0-9._ ()-]", "_", name or "").strip()
    return (cleaned or "zeuslc-download.bin")[:150]


async def _resolve_download(source: str, source_id: str, file_id: str) -> tuple[str, dict]:
    """Return (url, extra headers) for streaming the file."""
    if source == "github":
        return f"{external.GITHUB_API}/repos/{source_id}/releases/assets/{file_id}", {"Accept": "application/octet-stream"}
    if source == "modrinth":
        async with external.client() as http:
            r = await http.get(f"{external.MODRINTH_BASE}/version/{file_id}")
            if r.status_code == 404:
                raise HTTPException(status_code=404, detail="Versão não encontrada no Modrinth")
            r.raise_for_status()
            version = r.json()
        files = version.get("files") or []
        chosen = next((f for f in files if f.get("primary")), files[0] if files else None)
        if not chosen or not chosen.get("url"):
            raise HTTPException(status_code=404, detail="Arquivo sem URL de download")
        return chosen["url"], {}
    if source == "curseforge":
        data = await _cf_get(f"/v1/mods/{source_id}/files/{file_id}/download-url")
        url = data.get("data") if isinstance(data, dict) else None
        if not url or urlparse(url).scheme != "https":
            raise HTTPException(status_code=502, detail="URL de download inesperada do CurseForge")
        return url, {"x-api-key": external.curseforge_key() or ""}
    raise HTTPException(status_code=400, detail="Fonte de download desconhecida")


@router.get("/catalog/download/{source}/{source_id:path}/{file_id}")
async def download_file(
    source: str,
    source_id: str,
    file_id: str,
    filename: str = Query("zeuslc-download.bin", max_length=200),
):
    url, extra_headers = await _resolve_download(source, source_id.strip()[:300], file_id.strip()[:100])
    if source != "github":
        host = (urlparse(url).hostname or "").lower()
        if host not in ALLOWED_DOWNLOAD_HOSTS:
            raise HTTPException(status_code=502, detail="Host de download não permitido")

    async def stream():
        async with external.client() as http:
            try:
                async with http.stream("GET", url, headers=extra_headers) as r:
                    if r.status_code >= 400:
                        raise HTTPException(status_code=502, detail=f"Falha no download (HTTP {r.status_code})")
                    async for chunk in r.aiter_bytes(65536):
                        yield chunk
            except HTTPException:
                raise
            except httpx.HTTPError:
                raise HTTPException(status_code=502, detail="Falha ao baixar do provedor")

    return StreamingResponse(
        stream(),
        media_type="application/octet-stream",
        headers={"Content-Disposition": f'attachment; filename="{_safe_filename(filename)}"'},
    )
