"""Minha Biblioteca — saved mods/addons with download status, stored in Mongo."""

from datetime import datetime, timezone
from uuid import uuid4

from fastapi import APIRouter, HTTPException
from pymongo import ReturnDocument

from lib.db import db
from models.library import LibraryCreate, LibraryItem, LibraryStatusUpdate

router = APIRouter(prefix="/library")


def _utc(dt: datetime | None) -> datetime:
    """Motor hands back naive UTC datetimes — normalise before serialising."""
    if dt is None:
        return datetime.now(timezone.utc)
    return dt if dt.tzinfo else dt.replace(tzinfo=timezone.utc)


@router.get("", response_model=list[LibraryItem])
async def list_library():
    docs = await db.library.find().sort("created_at", -1).to_list(500)
    out = []
    for d in docs:
        d["created_at"] = _utc(d.get("created_at"))
        d["updated_at"] = _utc(d.get("updated_at"))
        out.append(LibraryItem(**d))
    return out


@router.post("", response_model=LibraryItem)
async def add_to_library(payload: LibraryCreate):
    now = datetime.now(timezone.utc)
    doc = payload.model_dump()
    doc.update({"id": str(uuid4()), "status": "pendente", "created_at": now, "updated_at": now})
    # Idempotent: re-adding an existing item keeps the original record untouched.
    await db.library.update_one(
        {"source": payload.source, "source_id": payload.source_id},
        {"$setOnInsert": doc},
        upsert=True,
    )
    saved = await db.library.find_one({"source": payload.source, "source_id": payload.source_id})
    if not saved:
        raise HTTPException(status_code=500, detail="Falha ao salvar na biblioteca")
    saved["created_at"] = _utc(saved.get("created_at"))
    saved["updated_at"] = _utc(saved.get("updated_at"))
    return LibraryItem(**saved)


@router.patch("/{item_id}", response_model=LibraryItem)
async def update_library_item(item_id: str, payload: LibraryStatusUpdate):
    updated = await db.library.find_one_and_update(
        {"id": item_id},
        {"$set": {"status": payload.status, "updated_at": datetime.now(timezone.utc)}},
        return_document=ReturnDocument.AFTER,
    )
    if not updated:
        raise HTTPException(status_code=404, detail="Item não encontrado na biblioteca")
    updated["created_at"] = _utc(updated.get("created_at"))
    updated["updated_at"] = _utc(updated.get("updated_at"))
    return LibraryItem(**updated)


@router.delete("/{item_id}", status_code=204)
async def remove_library_item(item_id: str):
    result = await db.library.delete_one({"id": item_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Item não encontrado na biblioteca")
    return None
