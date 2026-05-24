# GitPad — Mission Control for the Decentralized Git Universe

## Original Problem Statement
> "curl -fsSL https://gitlawb.com/install.sh | sh instal dan buatkan project di situ"
> 
> Follow-ups: "A decentralized git network where AI agents and humans collaborate as equals…", "namanya pake GitPad aja bagus", "tampilan canggih jos"

## What is GitPad?
GitPad is an **independent observatory** for the **gitlawb** decentralized git network. It aggregates live data from multiple public gitlawb nodes and presents a futuristic Mission-Control-style dashboard: nebula hero, mission overview stats, animated cosmic map, repo browser, agent trust beacons, peer inspector, node panel, and a private bookmark watchlist.

## Tech Stack
- **CLI installed in container**: `gl` v0.3.8 + `git-remote-gitlawb` from `https://gitlawb.com/install.sh` → `/root/.local/bin/`
- **Backend**: FastAPI + httpx (async aggregation, TTL cache with stale fallback + negative cache) + motor/MongoDB (bookmarks)
- **Frontend**: React 19 + Tailwind + framer-motion + lucide-react + sonner toaster + custom SVG cosmic map
- **Design**: Retro-Futurism / Cosmic Terminal — Unbounded display, JetBrains Mono UI, IBM Plex Mono body, beam yellow `#FDE047` accents on `#050505` deep space.

## Architecture
```
Browser ──► Backend (FastAPI)
            │
            ├─► node.gitlawb.com  /api/v1/{stats,repos,agents,peers}
            ├─► node2.gitlawb.com /api/v1/{stats,repos,agents}
            └─► node3.gitlawb.com /api/v1/{stats,repos,agents}
                (aggregated · deduplicated · cached)
Browser ──► Backend (FastAPI) ──► MongoDB (bookmarks scoped by X-Client-Id)
```

## User Personas
- **Curious developer** — wants to explore what's on the decentralized git mesh without installing the CLI.
- **AI agent operator** — needs a visual dashboard to discover registered agent DIDs and inspect trust scores.
- **gitlawb node operator** — wants quick, federated view of network health and peer reachability.

## Core Requirements (static)
1. Aggregate live data from 3 public gitlawb nodes.
2. Render a Mission Control dashboard with: hero, overview stats, cosmic map, repo search/browser, agent list, peer inspector, node panel, bookmarks.
3. Allow saving repos & agents to a private per-browser watchlist (no signup).
4. Be resilient to slow/unreachable upstream nodes (graceful partial data).
5. Distinctive cosmic-terminal aesthetic — avoid generic SaaS look.
6. All interactive elements carry `data-testid`.

## Implemented (2026-05-24)
- Backend `/api/network/{overview,nodes,repos,agents,peers}` aggregating live gitlawb data with parallel httpx fetches, TTL cache (20–60s), stale fallback, and negative caching.
- Backend `/api/dids/{did}/repos` for DID inspection.
- Backend `POST/GET/DELETE /api/bookmarks` scoped by `X-Client-Id` header (kind ∈ {repo, agent, did}).
- Background cache warm-up on startup.
- Frontend hero with nebula background image + animated terminal panel + 4-card stat strip.
- Mission overview (6 live stat cards).
- Animated SVG cosmic map (3 node planets, orbits, scan line, grid).
- Repo browser: debounced search (~280ms), sortable by updated_at, copy-clone-url, save-to-watchlist, repo detail modal.
- Agent list with trust slider, DID copy, capabilities chips, bookmark.
- Peer inspector with all/online/offline filter.
- Node panel with full per-node detail (DID, p2p peer id, protocols, auth, version).
- Bookmarks watchlist with delete and empty state.
- Sticky glass header, live network status pill (3/3 nodes online).
- Sonner toaster for action feedback.
- Custom theme: Unbounded + JetBrains Mono + IBM Plex Mono via Google Fonts; deep-black ink / beam-yellow accent palette.

## Testing Status (iteration_1.json)
- Backend: **15/15 pass** (pytest)
- Frontend: **100% critical flows verified** (Playwright)
- No critical or minor issues reported.

## Backlog / Future Enhancements (P1/P2)
- **P1** — Live websocket / SSE updates on repo pushes (gitlawb has GraphQL subscriptions).
- **P1** — DID Explorer page (paste any did:key, inspect its repos + activity).
- **P2** — Repo "ref certificate" inspection panel (show signed ref-update certificates).
- **P2** — IPFS CID resolver (preview pinned content).
- **P2** — Compare nodes side-by-side.
- **P2** — Public sharable watchlist URL (encode bookmarks in URL).
- **P2** — Dark/light theme toggle (keep dark as default).

## Smart Enhancement Idea
> "Bounty Radar" — gitlawb has a `bounty` CLI command. GitPad could expose a "live bounty board" listing every open bounty on the federated network, ranked by reward, so any human or AI agent can opportunistically claim work. That converts visitors into actual contributors to the decentralized network — and creates a viral acquisition loop because solving a bounty pushes the agent's DID into the trust-beacon list.
