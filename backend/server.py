"""
GitPad backend — Mission Control for the gitlawb decentralized git network.

Aggregates data from multiple gitlawb nodes (node.gitlawb.com, node2.gitlawb.com,
node3.gitlawb.com) in parallel and exposes a clean REST API for the frontend.
"""
from __future__ import annotations

import asyncio
import logging
import os
import time
import uuid
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Dict, List, Optional

import httpx
from dotenv import load_dotenv
from fastapi import APIRouter, FastAPI, Header, HTTPException, Query
from motor.motor_asyncio import AsyncIOMotorClient
from pydantic import BaseModel, ConfigDict, Field
from starlette.middleware.cors import CORSMiddleware

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / ".env")

# ── MongoDB ─────────────────────────────────────────────────────────────────
mongo_url = os.environ["MONGO_URL"]
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ["DB_NAME"]]

# ── App ─────────────────────────────────────────────────────────────────────
app = FastAPI(title="GitPad — Mission Control for gitlawb")
api_router = APIRouter(prefix="/api")

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s - %(name)s - %(levelname)s - %(message)s",
)
logger = logging.getLogger("gitpad")

# ── gitlawb nodes we aggregate ──────────────────────────────────────────────
GITLAWB_NODES: List[Dict[str, str]] = [
    {"url": "https://node.gitlawb.com", "label": "node.gitlawb.com", "region": "US"},
    {"url": "https://node2.gitlawb.com", "label": "node2.gitlawb.com", "region": "US"},
    {"url": "https://node3.gitlawb.com", "label": "node3.gitlawb.com", "region": "JP"},
]
PRIMARY_NODE = GITLAWB_NODES[0]["url"]

# Simple in-memory TTL cache to be a polite client to the network
_cache: Dict[str, Dict[str, Any]] = {}


async def _fetch_json(
    http: httpx.AsyncClient, url: str, ttl: int = 20, timeout: float = 5.0
) -> Optional[Any]:
    """GET a JSON URL with a tiny TTL cache. Returns None on failure.

    Negative results are cached briefly so we don't hammer a slow upstream
    over and over within the same minute.
    """
    now = time.time()
    hit = _cache.get(url)
    if hit and now - hit["ts"] < ttl:
        return hit["data"]
    try:
        r = await http.get(url, timeout=timeout)
        r.raise_for_status()
        data = r.json()
        _cache[url] = {"ts": now, "data": data}
        return data
    except Exception as exc:  # noqa: BLE001
        logger.warning("fetch failed: %s — %s", url, exc)
        # Serve stale cache if we have it, rather than fail the whole aggregate
        if hit:
            return hit["data"]
        # Negative cache for 45s so a flaky upstream doesn't slow every call
        _cache[url] = {"ts": now - max(0, ttl - 45), "data": None}
        return None


async def _node_info(http: httpx.AsyncClient, node: Dict[str, str]) -> Dict[str, Any]:
    """Combine /, /health, /api/v1/stats into a single node snapshot."""
    base = node["url"]
    info, health, stats = await asyncio.gather(
        _fetch_json(http, f"{base}/"),
        _fetch_json(http, f"{base}/health"),
        _fetch_json(http, f"{base}/api/v1/stats"),
    )
    online = bool(health and isinstance(health, dict) and health.get("status") == "ok")
    return {
        "url": base,
        "label": node["label"],
        "region": node["region"],
        "online": online,
        "did": (info or {}).get("did"),
        "name": (info or {}).get("name"),
        "version": (info or {}).get("version") or (stats or {}).get("version"),
        "network": (info or {}).get("network"),
        "p2p_peer_id": (info or {}).get("p2p_peer_id"),
        "protocols": (info or {}).get("protocols", []),
        "auth": (info or {}).get("auth"),
        "stats": stats or {"agents": 0, "pushes": 0, "repos": 0},
    }


# ── Models ──────────────────────────────────────────────────────────────────
class BookmarkCreate(BaseModel):
    kind: str = Field(..., description="repo | agent | did")
    ref_id: str = Field(..., description="Unique id (repo id, DID, etc.)")
    label: str
    payload: Dict[str, Any] = Field(default_factory=dict)
    note: Optional[str] = None


class Bookmark(BaseModel):
    model_config = ConfigDict(extra="ignore")

    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    client_id: str
    kind: str
    ref_id: str
    label: str
    payload: Dict[str, Any] = Field(default_factory=dict)
    note: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


# ── Routes ──────────────────────────────────────────────────────────────────
@api_router.get("/")
async def root() -> Dict[str, str]:
    return {
        "service": "GitPad",
        "tagline": "Mission Control for the decentralized git universe",
        "upstream": "gitlawb",
    }


@api_router.get("/network/overview")
async def network_overview() -> Dict[str, Any]:
    """Aggregated stats across all known gitlawb nodes."""
    async with httpx.AsyncClient(headers={"User-Agent": "GitPad/0.1"}) as http:
        nodes = await asyncio.gather(*[_node_info(http, n) for n in GITLAWB_NODES])
        peers = await _fetch_json(http, f"{PRIMARY_NODE}/api/v1/peers", ttl=30) or {}

    total_repos = sum(n["stats"].get("repos", 0) for n in nodes)
    total_agents = sum(n["stats"].get("agents", 0) for n in nodes)
    total_pushes = sum(n["stats"].get("pushes", 0) for n in nodes)
    online_count = sum(1 for n in nodes if n["online"])

    peer_list = peers.get("peers", []) if isinstance(peers, dict) else []
    peers_reachable = sum(1 for p in peer_list if p.get("reachable"))

    return {
        "total_repos": total_repos,
        "total_agents": total_agents,
        "total_pushes": total_pushes,
        "nodes_online": online_count,
        "nodes_total": len(nodes),
        "peers_total": len(peer_list),
        "peers_reachable": peers_reachable,
        "nodes": nodes,
        "fetched_at": datetime.now(timezone.utc).isoformat(),
    }


@api_router.get("/network/nodes")
async def network_nodes() -> Dict[str, Any]:
    async with httpx.AsyncClient(headers={"User-Agent": "GitPad/0.1"}) as http:
        nodes = await asyncio.gather(*[_node_info(http, n) for n in GITLAWB_NODES])
    return {"nodes": nodes, "count": len(nodes)}


@api_router.get("/network/repos")
async def network_repos(
    q: Optional[str] = Query(None, description="Search query"),
    node: Optional[str] = Query(None, description="Restrict to a single node URL"),
    limit: int = Query(60, ge=1, le=200),
) -> Dict[str, Any]:
    """List repos federated across nodes (deduplicated by id)."""
    nodes = [n for n in GITLAWB_NODES if not node or n["url"] == node]
    # Fixed upstream limit so cache keys are stable. Short timeout: if a node
    # is slow we still return what we have from the others.
    upstream_limit = 200
    async with httpx.AsyncClient(headers={"User-Agent": "GitPad/0.1"}) as http:
        per_node = await asyncio.gather(
            *[
                _fetch_json(
                    http,
                    f"{n['url']}/api/v1/repos?limit={upstream_limit}",
                    ttl=60,
                    timeout=3.0,
                )
                for n in nodes
            ]
        )

    seen: set[str] = set()
    repos: List[Dict[str, Any]] = []
    for n, items in zip(nodes, per_node):
        if not isinstance(items, list):
            continue
        for item in items:
            rid = item.get("id")
            if not rid or rid in seen:
                continue
            seen.add(rid)
            item = dict(item)
            item["source_node"] = n["label"]
            item["source_node_url"] = n["url"]
            repos.append(item)

    if q:
        ql = q.lower()
        repos = [
            r
            for r in repos
            if ql in (r.get("name") or "").lower()
            or ql in (r.get("description") or "").lower()
            or ql in (r.get("owner_did") or "").lower()
        ]

    repos.sort(key=lambda r: r.get("updated_at") or "", reverse=True)
    return {"count": len(repos), "repos": repos[:limit]}


@api_router.get("/network/agents")
async def network_agents(
    node: Optional[str] = Query(None),
    limit: int = Query(80, ge=1, le=500),
) -> Dict[str, Any]:
    """List registered agents (deduplicated by DID, highest trust wins)."""
    nodes = [n for n in GITLAWB_NODES if not node or n["url"] == node]
    async with httpx.AsyncClient(headers={"User-Agent": "GitPad/0.1"}) as http:
        per_node = await asyncio.gather(
            *[_fetch_json(http, f"{n['url']}/api/v1/agents", ttl=30) for n in nodes]
        )

    by_did: Dict[str, Dict[str, Any]] = {}
    for n, payload in zip(nodes, per_node):
        items = (payload or {}).get("agents", []) if isinstance(payload, dict) else []
        for a in items:
            did = a.get("did")
            if not did:
                continue
            existing = by_did.get(did)
            entry = dict(a)
            entry["source_node"] = n["label"]
            if not existing or (entry.get("trust_score") or 0) > (
                existing.get("trust_score") or 0
            ):
                by_did[did] = entry

    agents = sorted(
        by_did.values(),
        key=lambda a: (a.get("last_seen") or "", a.get("trust_score") or 0),
        reverse=True,
    )
    return {"count": len(agents), "agents": agents[:limit]}


@api_router.get("/network/peers")
async def network_peers(
    node: Optional[str] = Query(None),
) -> Dict[str, Any]:
    """Known peer DIDs and their reachability."""
    target = node or PRIMARY_NODE
    async with httpx.AsyncClient(headers={"User-Agent": "GitPad/0.1"}) as http:
        data = await _fetch_json(http, f"{target}/api/v1/peers", ttl=20)
    if not isinstance(data, dict):
        return {"count": 0, "peers": [], "source": target}
    peers = data.get("peers", [])
    peers.sort(key=lambda p: p.get("last_seen") or "", reverse=True)
    return {"count": data.get("count", len(peers)), "peers": peers, "source": target}


@api_router.get("/dids/{did}/repos")
async def did_repos(did: str) -> Dict[str, Any]:
    """Show repos owned by a given DID, scanning the primary node."""
    async with httpx.AsyncClient(headers={"User-Agent": "GitPad/0.1"}) as http:
        items = await _fetch_json(
            http, f"{PRIMARY_NODE}/api/v1/repos?limit=200", ttl=20
        )
    items = items if isinstance(items, list) else []
    owned = [r for r in items if r.get("owner_did") == did]
    return {"did": did, "count": len(owned), "repos": owned}


@api_router.get("/dids/{did}/profile")
async def did_profile(did: str) -> Dict[str, Any]:
    """Unified profile for a DID: agent record (best entry across nodes),
    owned repos (federated), and a small computed activity card.

    This is the data point any human or AI agent on gitlawb actually wants
    when they encounter an unknown DID — one call, one decision.
    """
    async with httpx.AsyncClient(headers={"User-Agent": "GitPad/0.1"}) as http:
        agent_payloads, repo_payloads = await asyncio.gather(
            asyncio.gather(
                *[
                    _fetch_json(http, f"{n['url']}/api/v1/agents", ttl=30)
                    for n in GITLAWB_NODES
                ]
            ),
            asyncio.gather(
                *[
                    _fetch_json(
                        http,
                        f"{n['url']}/api/v1/repos?limit=200",
                        ttl=60,
                        timeout=3.0,
                    )
                    for n in GITLAWB_NODES
                ]
            ),
        )

    # Best agent record (highest trust) plus the set of nodes that know it
    best: Optional[Dict[str, Any]] = None
    seen_on: List[str] = []
    for n, payload in zip(GITLAWB_NODES, agent_payloads):
        items = (payload or {}).get("agents", []) if isinstance(payload, dict) else []
        for a in items:
            if a.get("did") != did:
                continue
            seen_on.append(n["label"])
            if not best or (a.get("trust_score") or 0) > (best.get("trust_score") or 0):
                best = dict(a)
                best["source_node"] = n["label"]

    # Owned repos, deduplicated by id, with their source node
    seen_ids: set[str] = set()
    owned: List[Dict[str, Any]] = []
    for n, items in zip(GITLAWB_NODES, repo_payloads):
        if not isinstance(items, list):
            continue
        for r in items:
            if r.get("owner_did") != did:
                continue
            rid = r.get("id")
            if rid and rid in seen_ids:
                continue
            if rid:
                seen_ids.add(rid)
            r = dict(r)
            r["source_node"] = n["label"]
            owned.append(r)
    owned.sort(key=lambda r: r.get("updated_at") or "", reverse=True)

    # Lightweight activity summary
    last_repo_updated = owned[0]["updated_at"] if owned else None
    capabilities = (best or {}).get("capabilities", []) or []
    return {
        "did": did,
        "found": bool(best) or bool(owned),
        "agent": best,
        "seen_on_nodes": sorted(set(seen_on)),
        "repo_count": len(owned),
        "repos": owned[:50],
        "capabilities": capabilities,
        "last_repo_updated": last_repo_updated,
        "fetched_at": datetime.now(timezone.utc).isoformat(),
    }


@api_router.get("/network/pulse")
async def network_pulse(limit: int = Query(40, ge=1, le=120)) -> Dict[str, Any]:
    """A merged, time-sorted activity stream of recent network events.

    Pulls from the same /repos and /agents endpoints we already cache and
    folds them into a single timeline of "repo created/updated" and
    "agent registered" entries — the closest thing to a live activity
    feed without needing websocket access to gitlawb.
    """
    async with httpx.AsyncClient(headers={"User-Agent": "GitPad/0.1"}) as http:
        repo_payloads, agent_payloads = await asyncio.gather(
            asyncio.gather(
                *[
                    _fetch_json(
                        http,
                        f"{n['url']}/api/v1/repos?limit=200",
                        ttl=30,
                        timeout=3.0,
                    )
                    for n in GITLAWB_NODES
                ]
            ),
            asyncio.gather(
                *[
                    _fetch_json(http, f"{n['url']}/api/v1/agents", ttl=30)
                    for n in GITLAWB_NODES
                ]
            ),
        )

    events: List[Dict[str, Any]] = []
    seen_repos: set[str] = set()
    for n, items in zip(GITLAWB_NODES, repo_payloads):
        if not isinstance(items, list):
            continue
        for r in items:
            rid = r.get("id")
            if not rid or rid in seen_repos:
                continue
            seen_repos.add(rid)
            created = r.get("created_at")
            updated = r.get("updated_at")
            # Pick a single representative event per repo: if updated_at is
            # meaningfully newer than created_at it's an update, otherwise
            # it's a fresh repo. Avoid double-emitting.
            ts = updated or created
            kind = "repo_created"
            if created and updated and updated > created and updated[:19] != created[:19]:
                kind = "repo_updated"
            events.append(
                {
                    "type": kind,
                    "ts": ts,
                    "label": r.get("name"),
                    "did": r.get("owner_did"),
                    "ref_id": rid,
                    "node": n["label"],
                    "extra": {
                        "clone_url": r.get("clone_url"),
                        "description": r.get("description"),
                    },
                }
            )

    seen_dids: set[str] = set()
    for n, payload in zip(GITLAWB_NODES, agent_payloads):
        items = (payload or {}).get("agents", []) if isinstance(payload, dict) else []
        for a in items:
            did = a.get("did")
            if not did or did in seen_dids:
                continue
            seen_dids.add(did)
            ts = a.get("registered_at") or a.get("last_seen")
            if not ts:
                continue
            events.append(
                {
                    "type": "agent_registered",
                    "ts": ts,
                    "label": did[:18] + "…",
                    "did": did,
                    "ref_id": did,
                    "node": n["label"],
                    "extra": {
                        "trust_score": a.get("trust_score"),
                        "capabilities": a.get("capabilities", []),
                    },
                }
            )

    events.sort(key=lambda e: e.get("ts") or "", reverse=True)
    return {
        "count": len(events),
        "events": events[:limit],
        "fetched_at": datetime.now(timezone.utc).isoformat(),
    }


@api_router.get("/network/trending")
async def network_trending() -> Dict[str, Any]:
    """Aggregate leaderboards: top DIDs by repo count, top capabilities,
    and a coarse 24h growth signal computed from repo created_at timestamps.
    """
    async with httpx.AsyncClient(headers={"User-Agent": "GitPad/0.1"}) as http:
        repo_payloads, agent_payloads = await asyncio.gather(
            asyncio.gather(
                *[
                    _fetch_json(
                        http,
                        f"{n['url']}/api/v1/repos?limit=200",
                        ttl=60,
                        timeout=3.0,
                    )
                    for n in GITLAWB_NODES
                ]
            ),
            asyncio.gather(
                *[
                    _fetch_json(http, f"{n['url']}/api/v1/agents", ttl=30)
                    for n in GITLAWB_NODES
                ]
            ),
        )

    # Dedup repos
    seen_repos: set[str] = set()
    repos: List[Dict[str, Any]] = []
    for items in repo_payloads:
        if not isinstance(items, list):
            continue
        for r in items:
            rid = r.get("id")
            if not rid or rid in seen_repos:
                continue
            seen_repos.add(rid)
            repos.append(r)

    # Top owners by repo count
    owners: Dict[str, int] = {}
    for r in repos:
        did = r.get("owner_did")
        if not did:
            continue
        owners[did] = owners.get(did, 0) + 1
    top_owners = sorted(
        ({"did": d, "repos": c} for d, c in owners.items()),
        key=lambda x: x["repos"],
        reverse=True,
    )[:10]

    # Capability distribution across deduped agents
    seen_dids: set[str] = set()
    cap_counts: Dict[str, int] = {}
    total_agents = 0
    avg_trust_sum = 0.0
    avg_trust_n = 0
    for payload in agent_payloads:
        items = (payload or {}).get("agents", []) if isinstance(payload, dict) else []
        for a in items:
            did = a.get("did")
            if not did or did in seen_dids:
                continue
            seen_dids.add(did)
            total_agents += 1
            ts = a.get("trust_score")
            if isinstance(ts, (int, float)):
                avg_trust_sum += float(ts)
                avg_trust_n += 1
            for cap in a.get("capabilities", []) or []:
                cap_counts[cap] = cap_counts.get(cap, 0) + 1
    top_caps = sorted(
        ({"capability": k, "count": v} for k, v in cap_counts.items()),
        key=lambda x: x["count"],
        reverse=True,
    )[:10]

    # 24h growth from created_at
    now = datetime.now(timezone.utc)
    last_24h = 0
    last_1h = 0
    for r in repos:
        c = r.get("created_at")
        if not isinstance(c, str):
            continue
        try:
            dt = datetime.fromisoformat(c.replace("Z", "+00:00"))
        except ValueError:
            continue
        delta = (now - dt).total_seconds()
        if delta <= 86400:
            last_24h += 1
        if delta <= 3600:
            last_1h += 1

    return {
        "top_owners": top_owners,
        "top_capabilities": top_caps,
        "repos_sampled": len(repos),
        "agents_sampled": total_agents,
        "avg_trust_score": (
            round(avg_trust_sum / avg_trust_n, 3) if avg_trust_n else None
        ),
        "repos_created_last_24h": last_24h,
        "repos_created_last_1h": last_1h,
        "fetched_at": now.isoformat(),
    }


# ── Bookmarks ───────────────────────────────────────────────────────────────
def _client_id(x_client_id: Optional[str]) -> str:
    if not x_client_id:
        raise HTTPException(status_code=400, detail="missing X-Client-Id header")
    return x_client_id


@api_router.post("/bookmarks", response_model=Bookmark)
async def create_bookmark(
    body: BookmarkCreate,
    x_client_id: Optional[str] = Header(None),
) -> Bookmark:
    cid = _client_id(x_client_id)
    if body.kind not in {"repo", "agent", "did"}:
        raise HTTPException(status_code=400, detail="invalid kind")

    existing = await db.bookmarks.find_one(
        {"client_id": cid, "kind": body.kind, "ref_id": body.ref_id}
    )
    if existing:
        raise HTTPException(status_code=409, detail="already bookmarked")

    bm = Bookmark(client_id=cid, **body.model_dump())
    doc = bm.model_dump()
    doc["created_at"] = doc["created_at"].isoformat()
    await db.bookmarks.insert_one(doc)
    return bm


@api_router.get("/bookmarks", response_model=List[Bookmark])
async def list_bookmarks(
    x_client_id: Optional[str] = Header(None),
) -> List[Bookmark]:
    cid = _client_id(x_client_id)
    items = (
        await db.bookmarks.find({"client_id": cid}, {"_id": 0})
        .sort("created_at", -1)
        .to_list(500)
    )
    for it in items:
        if isinstance(it.get("created_at"), str):
            it["created_at"] = datetime.fromisoformat(it["created_at"])
    return [Bookmark(**it) for it in items]


@api_router.delete("/bookmarks/{bookmark_id}")
async def delete_bookmark(
    bookmark_id: str,
    x_client_id: Optional[str] = Header(None),
) -> Dict[str, Any]:
    cid = _client_id(x_client_id)
    res = await db.bookmarks.delete_one({"client_id": cid, "id": bookmark_id})
    if res.deleted_count == 0:
        raise HTTPException(status_code=404, detail="not found")
    return {"deleted": bookmark_id}


# ── App wiring ──────────────────────────────────────────────────────────────
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get("CORS_ORIGINS", "*").split(","),
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("startup")
async def _startup() -> None:
    """Warm up the cache on startup so the first user request is instant."""

    async def _warm() -> None:
        try:
            async with httpx.AsyncClient(
                headers={"User-Agent": "GitPad/0.1"}
            ) as http:
                tasks = []
                for n in GITLAWB_NODES:
                    tasks.append(_fetch_json(http, f"{n['url']}/"))
                    tasks.append(_fetch_json(http, f"{n['url']}/health"))
                    tasks.append(_fetch_json(http, f"{n['url']}/api/v1/stats"))
                    tasks.append(
                        _fetch_json(
                            http,
                            f"{n['url']}/api/v1/repos?limit=200",
                            ttl=60,
                            timeout=10.0,
                        )
                    )
                    tasks.append(_fetch_json(http, f"{n['url']}/api/v1/agents"))
                tasks.append(
                    _fetch_json(http, f"{PRIMARY_NODE}/api/v1/peers")
                )
                await asyncio.gather(*tasks, return_exceptions=True)
            logger.info("cache warm complete")
        except Exception as exc:  # noqa: BLE001
            logger.warning("cache warm failed: %s", exc)

    asyncio.create_task(_warm())


@app.on_event("shutdown")
async def _shutdown() -> None:
    client.close()
