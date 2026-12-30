"""HTTP clients for the external catalog providers: Modrinth, GitHub, CurseForge."""

import os

import httpx

MODRINTH_BASE = "https://api.modrinth.com/v2"
GITHUB_API = "https://api.github.com"
CURSEFORGE_API = "https://api.curseforge.com"

UA = "ZeusLC/1.0 (Minecraft launcher hub; +https://zeuslc.app)"

# CurseForge taxonomy (verified against docs.curseforge.com/rest-api)
CF_JAVA_GAME_ID = 432
CF_JAVA_MODS_CLASS = 6
CF_JAVA_MODPACKS_CLASS = 4471
CF_BEDROCK_GAME_ID = 78022
CF_BEDROCK_ADDONS_CLASS = 4984
CF_LOADER_IDS = {"forge": 1, "fabric": 4, "quilt": 5, "neoforge": 6}
CF_SORT_FIELDS = {"relevance": 1, "follows": 1, "downloads": 3, "updated": 2, "new": 11}
CF_RELEASE_TYPES = {1: "release", 2: "beta", 3: "alpha"}

# Streaming downloads need a generous read timeout (large .mcaddon/.jar files)
STREAM_TIMEOUT = httpx.Timeout(20.0, read=90.0, write=30.0, pool=30.0)


def curseforge_key() -> str | None:
    """The CurseForge key is optional — the launcher degrades to open providers."""
    return os.environ.get("CURSEFORGE_API_KEY", "").strip() or None


def client() -> httpx.AsyncClient:
    return httpx.AsyncClient(
        headers={"User-Agent": UA},
        timeout=STREAM_TIMEOUT,
        follow_redirects=True,
    )
