import React, { useCallback, useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { GitBranch, GitPullRequest, UserPlus, RefreshCw } from "lucide-react";
import { api } from "../lib/api";
import { timeAgo, truncateDid, copy } from "../lib/format";
import { toast } from "sonner";

const ICON = {
  repo_created: GitBranch,
  repo_updated: GitPullRequest,
  agent_registered: UserPlus,
};

const TONE = {
  repo_created: "text-signal-ok border-signal-ok/40",
  repo_updated: "text-beam border-beam/40",
  agent_registered: "text-cyan-300 border-cyan-300/30",
};

export default function PulseFeed({ onInspectDid }) {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("all");
  const [refreshedAt, setRefreshedAt] = useState(null);

  const load = useCallback(() => {
    api
      .pulse({ limit: 60 })
      .then((d) => {
        setEvents(Array.isArray(d.events) ? d.events : []);
        setRefreshedAt(new Date());
      })
      .catch(() => setEvents([]))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    load();
    const t = setInterval(load, 30000);
    return () => clearInterval(t);
  }, [load]);

  const visible = events.filter((e) =>
    filter === "all"
      ? true
      : filter === "repos"
      ? e.type.startsWith("repo")
      : e.type === "agent_registered"
  );

  return (
    <section
      id="pulse"
      className="relative border-b border-ink-200 py-16 md:py-24"
      data-testid="pulse-section"
    >
      <div className="max-w-[1400px] mx-auto px-6">
        <div className="flex items-end justify-between mb-8 gap-6 flex-wrap">
          <div>
            <div className="overline mb-3">// chapter 04 · live pulse</div>
            <h2 className="headline text-haze-100 text-4xl md:text-6xl">
              The network
              <br />
              <span className="text-beam">is breathing.</span>
            </h2>
            <p className="text-haze-400 text-sm mt-3 max-w-md">
              A merged stream of recent repo and agent events across every
              gitlawb node we observe. Auto-refreshes every 30 seconds.
            </p>
          </div>
          <div className="flex items-center gap-2 flex-wrap" data-testid="pulse-filter-group">
            {[
              { id: "all", label: "all" },
              { id: "repos", label: "repos" },
              { id: "agents", label: "agents" },
            ].map((f) => (
              <button
                key={f.id}
                onClick={() => setFilter(f.id)}
                className={`px-3 py-1.5 border font-mono text-[10px] uppercase tracking-[0.18em] transition-colors ${
                  filter === f.id
                    ? "border-beam text-beam bg-beam/5"
                    : "border-ink-200 text-haze-300 hover:text-beam hover:border-beam"
                }`}
                data-testid={`pulse-filter-${f.id}`}
              >
                {f.label}
              </button>
            ))}
            <button
              onClick={load}
              className="px-3 py-1.5 border border-ink-200 text-haze-300 hover:text-beam hover:border-beam font-mono text-[10px] uppercase tracking-[0.18em] flex items-center gap-1.5"
              data-testid="pulse-refresh"
            >
              <RefreshCw size={11} /> refresh
            </button>
          </div>
        </div>

        <div className="gp-card-flat" data-testid="pulse-feed">
          <div className="grid grid-cols-12 px-4 py-2 bg-ink-100/40 border-b border-ink-200 text-[10px] uppercase tracking-[0.2em] text-haze-400 font-mono">
            <div className="col-span-1">type</div>
            <div className="col-span-3">target</div>
            <div className="col-span-4">did / owner</div>
            <div className="col-span-2">node</div>
            <div className="col-span-2 text-right">when</div>
          </div>

          {loading && (
            <div className="px-6 py-10 text-center font-mono text-xs text-haze-500">
              <span className="term-cursor">streaming pulse</span>
            </div>
          )}

          <div className="divide-y divide-ink-200 max-h-[560px] overflow-y-auto">
            <AnimatePresence initial={false}>
              {visible.map((e, i) => {
                const Icon = ICON[e.type] || GitBranch;
                const tone = TONE[e.type] || "text-haze-300 border-ink-300";
                return (
                  <motion.div
                    key={`${e.type}:${e.ref_id}:${e.ts}`}
                    initial={{ opacity: 0, y: -4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    transition={{
                      duration: 0.18,
                      delay: Math.min(i, 16) * 0.008,
                    }}
                    className="grid grid-cols-12 px-4 py-2.5 items-center hover:bg-ink-100/30 font-mono text-[11px]"
                    data-testid={`pulse-row-${i}`}
                  >
                    <div className="col-span-1">
                      <span className={`gp-chip ${tone}`}>
                        <Icon size={10} />
                        {e.type === "repo_created"
                          ? "NEW"
                          : e.type === "repo_updated"
                          ? "UPD"
                          : "DID"}
                      </span>
                    </div>
                    <div className="col-span-3 text-haze-100 truncate" title={e.label}>
                      {e.label || "—"}
                    </div>
                    <button
                      className="col-span-4 truncate-did text-haze-300 hover:text-beam text-left"
                      onClick={async () => {
                        if (!e.did) return;
                        if (onInspectDid) {
                          onInspectDid(e.did);
                        } else if (await copy(e.did)) {
                          toast.success("DID copied");
                        }
                      }}
                      title={e.did}
                    >
                      {e.did ? truncateDid(e.did, 14, 8) : "—"}
                    </button>
                    <div className="col-span-2 text-haze-500 truncate">{e.node}</div>
                    <div className="col-span-2 text-right text-haze-400">
                      {timeAgo(e.ts)}
                    </div>
                  </motion.div>
                );
              })}
            </AnimatePresence>

            {!loading && visible.length === 0 && (
              <div className="px-6 py-10 text-center font-mono text-xs text-haze-500">
                no events match this filter
              </div>
            )}
          </div>

          <div className="px-4 py-2 border-t border-ink-200 font-mono text-[10px] uppercase tracking-[0.18em] text-haze-500 flex items-center justify-between">
            <span>
              {visible.length} / {events.length} events
            </span>
            <span>
              last sync · {refreshedAt ? timeAgo(refreshedAt.toISOString()) : "—"}
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
