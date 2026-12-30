"""Pydantic models for the launcher's local library (saved mods/addons)."""

from datetime import datetime
from uuid import uuid4

from pydantic import BaseModel, Field


def _utcnow() -> datetime:
    return datetime.now(timezone.utc)


class LibraryItemBase(BaseModel):
    source: str
    source_id: str
    kind: str = "mod"  # mod | modpack | addon
    slug: str = ""
    title: str
    icon_url: str | None = None
    loaders: list[str] = []
    latest_filename: str = ""
    latest_file_id: str = ""
    project_url: str | None = None


class LibraryItem(LibraryItemBase):
    id: str = Field(default_factory=lambda: str(uuid4()))
    status: str = "pendente"  # pendente | baixado
    created_at: datetime = Field(default_factory=_utcnow)
    updated_at: datetime = Field(default_factory=_utcnow)


class LibraryCreate(LibraryItemBase):
    pass


class LibraryStatusUpdate(BaseModel):
    status: str = Field(pattern="^(pendente|baixado)$")
