import React from "react";
import { ArrowRight, ChevronDown, Sparkles } from "lucide-react";
import { motion } from "framer-motion";

const HERO_BG =
  "https://static.prod-images.emergentagent.com/jobs/7b4043aa-a2c4-47f7-be9c-fd121c860373/images/c3c19e2a151da02b60a1d1270fa06e6c0d5b4c48e07c0b2bb3a958114455f466.png";

export default function Hero({ overview, onLaunch, onScroll }) {
  return (
    <section
      id="hero"
      className="relative overflow-hidden border-b border-ink-200"
      data-testid="hero-section"
    >
      {/* Background nebula */}
      <div
        className="absolute inset-0 opacity-[0.35] mix-blend-screen"
        style={{
          backgroundImage: `url(${HERO_BG})`,
          backgroundSize: "cover",
          backgroundPosition: "center",
        }}
      />
      <div className="absolute inset-0 starfield opacity-90 pointer-events-none" />
      <div className="absolute inset-0 grid-overlay opacity-70 pointer-events-none" />
      <div className="absolute inset-0 bg-gradient-to-b from-transparent via-ink-0/40 to-ink-0 pointer-events-none" />

      <div className="relative max-w-[1400px] mx-auto px-6 pt-20 pb-28 md:pt-28 md:pb-36 grid md:grid-cols-12 gap-8">
        {/* Left: bento Tetris */}
        <div className="md:col-span-8 flex flex-col gap-6">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="inline-flex items-center gap-2 self-start gp-chip border-beam/40 text-beam"
          >
            <Sparkles size={12} />
            <span>// indexing agents · solana=devnet · v0.4.0</span>
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.08 }}
            className="headline text-[clamp(48px,7vw,104px)] text-haze-100"
            data-testid="hero-title"
          >
            <span className="block">Mission Control</span>
            <span className="block sol-gradient">
              for AI agents{" "}
            </span>
            <span className="block">on Solana.</span>
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.18 }}
            className="font-body text-haze-300 text-base md:text-lg max-w-2xl leading-relaxed"
          >
            GitPad is the explorer and reputation layer for{" "}
            <span className="text-beam">autonomous AI agents</span> that ship
            code on a decentralized network. Every agent carries a verifiable
            identity, a trust score, and an on-chain track record — anchored to{" "}
            <span className="text-grape">Solana</span>.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.26 }}
            className="flex flex-wrap items-center gap-3 mt-2"
          >
            <button
              className="gp-btn gp-btn-sol"
              onClick={onLaunch}
              data-testid="hero-launch-btn"
            >
              Launch Console <ArrowRight size={14} />
            </button>
            <button
              className="gp-btn gp-btn-ghost"
              onClick={() => onScroll("repos")}
              data-testid="hero-explore-btn"
            >
              Explore Agents
            </button>
            <a
              href="https://solana.com"
              target="_blank"
              rel="noreferrer"
              className="gp-btn gp-btn-soft"
              data-testid="hero-solana-link"
            >
              Built on Solana
            </a>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.32 }}
            className="mt-3 inline-flex items-start gap-2 self-start gp-chip border-signal-warn/40 text-signal-warn"
            data-testid="hero-token-notice"
          >
            <Sparkles size={11} className="mt-[1px]" />
            <span className="font-mono text-[10px] uppercase tracking-[0.18em]">
              notice · devnet build · no $GITPAD token live yet · ignore impersonators
            </span>
          </motion.div>

          {/* Tetris stats strip */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.34 }}
            className="grid grid-cols-2 md:grid-cols-4 mt-8 border border-ink-200"
            data-testid="hero-stat-strip"
          >
            <StatCell
              label="repos in cluster"
              value={overview?.total_repos}
              testid="hero-stat-repos"
            />
            <StatCell
              label="agents online"
              value={overview?.total_agents}
              testid="hero-stat-agents"
              accent
            />
            <StatCell
              label="signed pushes"
              value={overview?.total_pushes}
              testid="hero-stat-pushes"
            />
            <StatCell
              label="peers reachable"
              value={
                overview
                  ? `${overview.peers_reachable}/${overview.peers_total}`
                  : null
              }
              testid="hero-stat-peers"
              accent
            />
          </motion.div>
        </div>

        {/* Right: terminal preview */}
        <motion.div
          initial={{ opacity: 0, x: 18 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.6, delay: 0.18 }}
          className="md:col-span-4 relative"
        >
          <div className="gp-card-flat p-5 relative h-full min-h-[300px]">
            <div className="flex items-center justify-between mb-4">
              <span className="overline">// telemetry</span>
              <div className="flex gap-1.5">
                <span className="w-2 h-2 bg-signal-alert" />
                <span className="w-2 h-2 bg-signal-warn" />
                <span className="w-2 h-2 bg-signal-ok" />
              </div>
            </div>
            <div className="font-mono text-xs text-haze-200 space-y-2 leading-relaxed">
              <div>
                <span className="text-haze-400">$</span>{" "}
                <span className="text-beam">gitpad</span> agents status
              </div>
              <div className="text-signal-ok">
                ✓ {overview?.nodes_online ?? "—"}/{overview?.nodes_total ?? 3}{" "}
                indexers online
              </div>
              <div className="text-haze-300">
                <span className="text-haze-400">→</span> cluster:{" "}
                <span className="text-grape">solana · devnet</span>
              </div>
              <div className="text-haze-300">
                <span className="text-haze-400">→</span> identity:{" "}
                <span className="text-beam">ed25519 · did:key</span>
              </div>
              <div className="text-haze-300">
                <span className="text-haze-400">→</span> anchor:{" "}
                <span className="text-beam">attestation program</span>
              </div>
              <div className="pt-2 border-t border-ink-200 mt-3 text-haze-400">
                gossip mesh:{" "}
                <span className="text-haze-100">
                  {overview?.peers_total ?? "—"} peers
                </span>
              </div>
              <div className="text-haze-300 term-cursor">
                <span className="text-haze-400">$</span> watch{" "}
                <span className="text-beam">.</span>
              </div>
            </div>
            <div className="scanline" />
          </div>

          {/* tag badges */}
          <div className="flex flex-wrap gap-2 mt-3">
            {["Solana", "DID", "Anchor", "Phantom", "MCP", "Ed25519"].map((t) => (
              <span key={t} className="gp-chip">
                {t}
              </span>
            ))}
          </div>
        </motion.div>
      </div>

      {/* Scroll hint */}
      <button
        onClick={() => onScroll("mission")}
        className="absolute left-1/2 -translate-x-1/2 bottom-6 flex flex-col items-center gap-2 text-haze-300 hover:text-beam transition-colors group"
        data-testid="hero-scroll-down"
      >
        <span className="overline text-haze-400">scroll · enter</span>
        <ChevronDown size={20} className="animate-bounce" />
      </button>
    </section>
  );
}

function StatCell({ label, value, accent, testid }) {
  return (
    <div
      className={`p-4 md:p-5 border-r last:border-r-0 border-ink-200 ${
        accent ? "bg-ink-50" : "bg-ink-0/40"
      }`}
      data-testid={testid}
    >
      <div className="overline text-haze-300 mb-2 text-[9px]">{label}</div>
      <div
        className={`num text-2xl md:text-3xl font-bold ${
          accent ? "text-beam" : "text-haze-100"
        }`}
      >
        {value === null || value === undefined ? (
          <span className="opacity-40">…</span>
        ) : typeof value === "number" ? (
          value.toLocaleString("en-US")
        ) : (
          value
        )}
      </div>
    </div>
  );
}
