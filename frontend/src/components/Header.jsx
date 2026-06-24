import React from "react";
import { Radar, Github, Compass, Telescope, Bookmark, Activity, TrendingUp, Search } from "lucide-react";

const NAV = [
  { id: "mission", label: "Mission", icon: Compass },
  { id: "map", label: "Cosmic Map", icon: Radar },
  { id: "pulse", label: "Pulse", icon: Activity },
  { id: "repos", label: "Repos", icon: Github },
  { id: "agents", label: "Agents", icon: Telescope },
  { id: "trending", label: "Trending", icon: TrendingUp },
  { id: "did-explorer", label: "DID", icon: Search },
  { id: "peers", label: "Peers" },
  { id: "nodes", label: "Nodes" },
  { id: "bookmarks", label: "Saved", icon: Bookmark },
];

export default function Header({ live, online, total, onJump }) {
  return (
    <header
      className="glass-header sticky top-0 z-40"
      data-testid="gitpad-header"
    >
      <div className="max-w-[1400px] mx-auto px-6 py-3 flex items-center gap-6">
        {/* Brand */}
        <button
          onClick={() => onJump("hero")}
          className="flex items-center gap-3 group"
          data-testid="brand-button"
        >
          <div className="relative w-8 h-8 border border-beam flex items-center justify-center">
            <div className="absolute inset-0 animate-spin-slow border border-beam/30" />
            <span className="num text-beam text-[10px] font-bold">GP</span>
          </div>
          <div className="flex flex-col leading-none text-left">
            <span className="font-display font-black tracking-tight text-haze-100 text-lg">
              GitPad
            </span>
            <span className="overline text-haze-300 text-[9px]">
              agents on solana
            </span>
          </div>
        </button>

        {/* Nav */}
        <nav className="hidden md:flex items-center gap-1 ml-4">
          {NAV.map((n) => (
            <button
              key={n.id}
              onClick={() => onJump(n.id)}
              className="px-3 py-2 text-xs font-mono uppercase tracking-[0.16em] text-haze-300 hover:text-beam hover:bg-ink-100/40 transition-colors"
              data-testid={`nav-${n.id}`}
            >
              {n.label}
            </button>
          ))}
        </nav>

        <div className="flex-1" />

        {/* Live indicator */}
        <div
          className="hidden sm:flex items-center gap-3 px-3 py-1.5 border border-ink-200 bg-ink-50"
          data-testid="network-status-pill"
        >
          <div className={live ? "live-dot" : "live-dot live-dot-warn"} />
          <div className="flex flex-col leading-none">
            <span className="text-[9px] uppercase tracking-[0.24em] text-haze-300">
              solana · devnet
            </span>
            <span className="num text-haze-100 text-[11px] mt-0.5">
              {online}/{total} nodes online
            </span>
          </div>
        </div>
      </div>
    </header>
  );
}
