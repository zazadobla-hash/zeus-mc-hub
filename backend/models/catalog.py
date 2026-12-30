"""Pydantic models for the unified catalog (Modrinth / GitHub / CurseForge)."""

from datetime import datetime

from pydantic import BaseModel, Field


class CatalogItem(BaseModel):
    source: str  # modrinth | curseforge | github
    source_id: str
    slug: str = ""
    title: str
    description: str = ""
    author: str = ""
    icon_url: str | None = None
    downloads: int = 0
    stars: int = 0
    loaders: list[str] = []
    game_versions: list[str] = []
    kind: str = "mod"  # mod | modpack | addon
    updated_at: datetime | None = None
    project_url: str | None = None


class CatalogFile(BaseModel):
    file_id: str
    filename: str
    display_name: str = ""
    size: int = 0
    game_versions: list[str] = []
    loaders: list[str] = []
    release_type: str = "release"
    date: datetime | None = None
    direct_url: str | None = None  # public URL when the provider needs no key


class CatalogDetail(BaseModel):
    item: CatalogItem
    description: str = ""
    files: list[CatalogFile] = []


class SearchResult(BaseModel):
    hits: list[CatalogItem] = []
    total: int = 0
    offset: int = 0
    limit: int = 20


class SourcesStatus(BaseModel):
    modrinth: bool = True
    curseforge: bool = False
    github: bool = True
