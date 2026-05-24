"""GitPad backend test suite — pytest.

Tests:
- service info
- /api/network/* aggregation
- /api/dids/{did}/repos
- /api/bookmarks CRUD with X-Client-Id header
"""
import os
import time
import uuid

import pytest
import requests

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL", "https://install-script-5.preview.emergentagent.com").rstrip("/")
API = f"{BASE_URL}/api"

CLIENT_ID = f"cid_test_{uuid.uuid4().hex[:10]}"


@pytest.fixture(scope="session")
def s():
    sess = requests.Session()
    sess.headers.update({"Content-Type": "application/json"})
    return sess


@pytest.fixture(scope="session")
def auth_s(s):
    s.headers.update({"X-Client-Id": CLIENT_ID})
    return s


# ── service info ────────────────────────────────────────────────────────────
class TestServiceInfo:
    def test_root(self, s):
        r = s.get(f"{API}/")
        assert r.status_code == 200
        d = r.json()
        assert d.get("service") == "GitPad"
        assert "upstream" in d


# ── network aggregation ─────────────────────────────────────────────────────
class TestNetwork:
    def test_overview(self, s):
        t0 = time.time()
        r = s.get(f"{API}/network/overview", timeout=15)
        elapsed = time.time() - t0
        assert r.status_code == 200
        d = r.json()
        for k in [
            "total_repos", "total_agents", "total_pushes",
            "nodes_online", "nodes_total", "peers_total",
            "peers_reachable", "nodes",
        ]:
            assert k in d, f"missing {k}"
        assert d["nodes_total"] == 3
        assert isinstance(d["nodes"], list) and len(d["nodes"]) == 3
        # Should be quick because of caching/parallel fetches
        assert elapsed < 8.0, f"overview too slow: {elapsed:.2f}s"

    def test_nodes(self, s):
        r = s.get(f"{API}/network/nodes")
        assert r.status_code == 200
        d = r.json()
        assert d["count"] == 3
        node = d["nodes"][0]
        for k in ["url", "label", "region", "online", "stats"]:
            assert k in node

    def test_repos_default(self, s):
        r = s.get(f"{API}/network/repos")
        assert r.status_code == 200
        d = r.json()
        assert "count" in d and "repos" in d
        assert isinstance(d["repos"], list)
        # If we got repos, check structure + sort + source_node
        if d["repos"]:
            assert "source_node" in d["repos"][0]
            # check sort by updated_at desc
            updated = [r.get("updated_at") or "" for r in d["repos"]]
            assert updated == sorted(updated, reverse=True)

    def test_repos_limit(self, s):
        r = s.get(f"{API}/network/repos?limit=5")
        assert r.status_code == 200
        assert len(r.json()["repos"]) <= 5

    def test_repos_search(self, s):
        r = s.get(f"{API}/network/repos?q=test&limit=20")
        assert r.status_code == 200
        # Search may legitimately return 0
        assert isinstance(r.json()["repos"], list)

    def test_agents(self, s):
        r = s.get(f"{API}/network/agents?limit=10")
        assert r.status_code == 200
        d = r.json()
        assert "count" in d and "agents" in d
        # Dedup check: dids unique
        dids = [a.get("did") for a in d["agents"]]
        assert len(dids) == len(set(dids))

    def test_peers(self, s):
        r = s.get(f"{API}/network/peers")
        assert r.status_code == 200
        d = r.json()
        assert "peers" in d and "count" in d and "source" in d

    def test_did_repos_unknown(self, s):
        r = s.get(f"{API}/dids/did:key:unknown_xyz/repos")
        assert r.status_code == 200
        d = r.json()
        assert d["count"] == 0
        assert d["repos"] == []


# ── bookmarks ───────────────────────────────────────────────────────────────
class TestBookmarks:
    def test_post_requires_client_id(self, s):
        # Use a fresh session without X-Client-Id
        r = requests.post(
            f"{API}/bookmarks",
            json={"kind": "repo", "ref_id": "x", "label": "x"},
        )
        assert r.status_code == 400

    def test_get_requires_client_id(self):
        r = requests.get(f"{API}/bookmarks")
        assert r.status_code == 400

    def test_invalid_kind(self, auth_s):
        r = auth_s.post(
            f"{API}/bookmarks",
            json={"kind": "bogus", "ref_id": "x", "label": "x"},
        )
        assert r.status_code == 400

    def test_create_and_get_and_dedupe(self, auth_s):
        ref = f"TEST_{uuid.uuid4().hex[:8]}"
        payload = {
            "kind": "repo",
            "ref_id": ref,
            "label": f"TEST_repo_{ref}",
            "payload": {"name": "demo"},
            "note": "from test suite",
        }
        r = auth_s.post(f"{API}/bookmarks", json=payload)
        assert r.status_code == 200, r.text
        bm = r.json()
        assert bm["client_id"] == CLIENT_ID
        assert bm["kind"] == "repo"
        assert bm["ref_id"] == ref
        assert bm["label"] == payload["label"]
        assert "id" in bm and isinstance(bm["id"], str)

        # GET — should contain this bookmark
        rg = auth_s.get(f"{API}/bookmarks")
        assert rg.status_code == 200
        items = rg.json()
        assert isinstance(items, list)
        ids = [i["id"] for i in items]
        assert bm["id"] in ids

        # sorted by created_at desc — first item should be most recent
        created = [i["created_at"] for i in items]
        assert created == sorted(created, reverse=True)

        # duplicate -> 409
        r2 = auth_s.post(f"{API}/bookmarks", json=payload)
        assert r2.status_code == 409

        # cleanup
        rd = auth_s.delete(f"{API}/bookmarks/{bm['id']}")
        assert rd.status_code == 200
        assert rd.json()["deleted"] == bm["id"]

        # verify deletion
        rg2 = auth_s.get(f"{API}/bookmarks")
        assert bm["id"] not in [i["id"] for i in rg2.json()]

    def test_delete_not_found(self, auth_s):
        r = auth_s.delete(f"{API}/bookmarks/does-not-exist-id")
        assert r.status_code == 404

    def test_isolation_between_clients(self, auth_s):
        ref = f"TEST_{uuid.uuid4().hex[:8]}"
        r = auth_s.post(
            f"{API}/bookmarks",
            json={"kind": "agent", "ref_id": ref, "label": "TEST_iso"},
        )
        assert r.status_code == 200
        bm_id = r.json()["id"]

        # Another client — should NOT see this bookmark
        r2 = requests.get(f"{API}/bookmarks", headers={"X-Client-Id": "cid_other_xyz"})
        assert r2.status_code == 200
        assert bm_id not in [i["id"] for i in r2.json()]

        # cleanup
        auth_s.delete(f"{API}/bookmarks/{bm_id}")
