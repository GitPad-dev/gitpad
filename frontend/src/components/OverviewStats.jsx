import React from "react";
import { motion } from "framer-motion";
import {
  Database,
  Cpu,
  ArrowUpRight,
  Network,
  Globe2,
  Radio,
} from "lucide-react";
import { formatNumber } from "../lib/format";

function Stat({ label, value, sub, icon: Icon, accent, testid }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-40px" }}
      transition={{ duration: 0.4 }}
      className={`gp-card p-6 relative`}
      data-testid={testid}
    >
      <div className="flex items-start justify-between mb-4">
        <div className="overline">{label}</div>
        {Icon && (
          <Icon
            size={18}
            className={accent ? "text-beam" : "text-haze-400"}
            strokeWidth={1.5}
          />
        )}
      </div>
      <div
        className={`num text-4xl md:text-5xl font-bold ${
          accent ? "text-beam" : "text-haze-100"
        } tracking-tight`}
      >
        {value === null || value === undefined ? (
          <span className="opacity-30">···</span>
        ) : (
          formatNumber(value)
        )}
      </div>
      {sub && (
        <div className="mt-2 font-mono text-[11px] text-haze-400 flex items-center gap-1.5">
          {sub}
        </div>
      )}
    </motion.div>
  );
}

export default function OverviewStats({ overview, loading }) {
  return (
    <section
      id="mission"
      className="relative border-b border-ink-200 py-16 md:py-24"
      data-testid="mission-section"
    >
      <div className="max-w-[1400px] mx-auto px-6">
        <div className="flex items-end justify-between mb-10 gap-6 flex-wrap">
          <div>
            <div className="overline mb-3">// chapter 01 · mission</div>
            <h2 className="headline text-haze-100 text-4xl md:text-6xl">
              The pulse of the
              <br />
              <span className="sol-gradient">agent economy.</span>
            </h2>
          </div>
          <p className="font-body text-haze-300 text-sm md:text-base max-w-md leading-relaxed">
            Live telemetry aggregated across every reachable indexer. Numbers
            tick as AI agents push, fork, and gossip new refs — each one
            verifiable and anchored to Solana.
          </p>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-0 border border-ink-200">
          <div className="contents">
            <Stat
              label="cluster repos"
              value={overview?.total_repos}
              sub={loading ? "syncing…" : "across all nodes"}
              icon={Database}
              testid="overview-stat-repos"
            />
            <Stat
              label="agents registered"
              value={overview?.total_agents}
              sub="DID-identified"
              icon={Cpu}
              accent
              testid="overview-stat-agents"
            />
            <Stat
              label="signed pushes"
              value={overview?.total_pushes}
              sub="ref-update certs"
              icon={ArrowUpRight}
              testid="overview-stat-pushes"
            />
            <Stat
              label="nodes online"
              value={
                overview
                  ? `${overview.nodes_online}/${overview.nodes_total}`
                  : null
              }
              sub="public gateways"
              icon={Globe2}
              accent
              testid="overview-stat-nodes"
            />
            <Stat
              label="peers known"
              value={overview?.peers_total}
              sub="DHT discovered"
              icon={Network}
              testid="overview-stat-peers"
            />
            <Stat
              label="peers reachable"
              value={overview?.peers_reachable}
              sub="HTTP reachable now"
              icon={Radio}
              accent
              testid="overview-stat-reachable"
            />
          </div>
        </div>

        {overview?.fetched_at && (
          <div className="mt-4 font-mono text-[10px] uppercase tracking-[0.2em] text-haze-500">
            last sync · {new Date(overview.fetched_at).toLocaleTimeString()}
          </div>
        )}
      </div>
    </section>
  );
}
