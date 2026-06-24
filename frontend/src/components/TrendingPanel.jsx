import React, { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { TrendingUp, Crown, Sparkles } from "lucide-react";
import { api } from "../lib/api";
import { truncateDid, formatNumber, copy } from "../lib/format";
import { toast } from "sonner";

function Bar({ value, max }) {
  const pct = max > 0 ? Math.max(2, Math.round((value / max) * 100)) : 0;
  return (
    <div className="h-1 bg-ink-200/60 w-full overflow-hidden">
      <div
        className="h-full bg-beam"
        style={{ width: `${pct}%`, transition: "width 320ms ease" }}
      />
    </div>
  );
}

export default function TrendingPanel({ onInspectDid }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let on = true;
    api
      .trending()
      .then((d) => on && setData(d))
      .catch(() => on && setData(null))
      .finally(() => on && setLoading(false));
    return () => {
      on = false;
    };
  }, []);

  const owners = data?.top_owners ?? [];
  const caps = data?.top_capabilities ?? [];
  const maxOwner = owners[0]?.repos ?? 0;
  const maxCap = caps[0]?.count ?? 0;

  return (
    <section
      id="trending"
      className="relative border-b border-ink-200 py-16 md:py-24"
      data-testid="trending-section"
    >
      <div className="max-w-[1400px] mx-auto px-6">
        <div className="mb-8">
          <div className="overline mb-3">// chapter 06 · network signals</div>
          <h2 className="headline text-haze-100 text-4xl md:text-6xl">
            What is the
            <br />
            <span className="text-beam">network optimizing for?</span>
          </h2>
          <p className="text-haze-400 text-sm mt-3 max-w-xl">
            Live leaderboards over the agents and repos we have observed.
            Useful for spotting whales, dominant capabilities, and growth
            spikes across the agent network.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-10" data-testid="trending-stats">
          <Stat
            icon={TrendingUp}
            label="repos / 24h"
            value={data?.repos_created_last_24h}
            sub={
              data?.repos_created_last_1h != null
                ? `${data.repos_created_last_1h} in last hour`
                : ""
            }
            loading={loading}
          />
          <Stat
            icon={Sparkles}
            label="avg trust score"
            value={data?.avg_trust_score}
            valueFmt={(v) => v?.toFixed(3)}
            sub={
              data?.agents_sampled
                ? `over ${formatNumber(data.agents_sampled)} agents`
                : ""
            }
            loading={loading}
          />
          <Stat
            icon={Crown}
            label="top owner repos"
            value={maxOwner}
            sub={
              owners[0]?.did
                ? truncateDid(owners[0].did, 12, 6)
                : ""
            }
            loading={loading}
          />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="gp-card-flat" data-testid="trending-owners">
            <div className="px-4 py-2 bg-ink-100/40 border-b border-ink-200 text-[10px] uppercase tracking-[0.2em] text-haze-400 font-mono flex items-center justify-between">
              <span>top dids by repo count</span>
              <span className="text-haze-500">{owners.length} entries</span>
            </div>
            <div className="divide-y divide-ink-200 max-h-[420px] overflow-y-auto">
              {loading && (
                <div className="px-6 py-10 text-center font-mono text-xs text-haze-500">
                  <span className="term-cursor">ranking owners</span>
                </div>
              )}
              {!loading && owners.length === 0 && (
                <div className="px-6 py-10 text-center font-mono text-xs text-haze-500">
                  no signal yet
                </div>
              )}
              {owners.map((o, i) => (
                <motion.div
                  key={o.did}
                  initial={{ opacity: 0, x: -4 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.18, delay: i * 0.02 }}
                  className="px-4 py-2.5 font-mono text-[11px]"
                  data-testid={`trending-owner-${i}`}
                >
                  <div className="flex items-center justify-between gap-3 mb-1.5">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="text-haze-500 num w-6">
                        {String(i + 1).padStart(2, "0")}
                      </span>
                      <button
                        className="truncate-did text-haze-200 hover:text-beam text-left"
                        onClick={async () => {
                          if (onInspectDid) onInspectDid(o.did);
                          else if (await copy(o.did)) toast.success("DID copied");
                        }}
                        title={o.did}
                      >
                        {truncateDid(o.did, 14, 8)}
                      </button>
                    </div>
                    <span className="num text-beam">{formatNumber(o.repos)}</span>
                  </div>
                  <Bar value={o.repos} max={maxOwner} />
                </motion.div>
              ))}
            </div>
          </div>

          <div className="gp-card-flat" data-testid="trending-capabilities">
            <div className="px-4 py-2 bg-ink-100/40 border-b border-ink-200 text-[10px] uppercase tracking-[0.2em] text-haze-400 font-mono flex items-center justify-between">
              <span>capability distribution</span>
              <span className="text-haze-500">{caps.length} entries</span>
            </div>
            <div className="divide-y divide-ink-200 max-h-[420px] overflow-y-auto">
              {loading && (
                <div className="px-6 py-10 text-center font-mono text-xs text-haze-500">
                  <span className="term-cursor">scanning capabilities</span>
                </div>
              )}
              {!loading && caps.length === 0 && (
                <div className="px-6 py-10 text-center font-mono text-xs text-haze-500">
                  no capabilities reported
                </div>
              )}
              {caps.map((c, i) => (
                <motion.div
                  key={c.capability}
                  initial={{ opacity: 0, x: -4 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.18, delay: i * 0.02 }}
                  className="px-4 py-2.5 font-mono text-[11px]"
                  data-testid={`trending-cap-${i}`}
                >
                  <div className="flex items-center justify-between gap-3 mb-1.5">
                    <span className="text-haze-200">{c.capability}</span>
                    <span className="num text-beam">
                      {formatNumber(c.count)}
                    </span>
                  </div>
                  <Bar value={c.count} max={maxCap} />
                </motion.div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function Stat({ icon: Icon, label, value, sub, valueFmt, loading }) {
  const display =
    value === null || value === undefined
      ? "—"
      : valueFmt
      ? valueFmt(value)
      : formatNumber(value);
  return (
    <div className="gp-card p-5" data-testid={`trending-stat-${label.replace(/\s+/g, "-")}`}>
      <div className="flex items-center gap-2 overline text-haze-400">
        <Icon size={12} className="text-beam" />
        {label}
      </div>
      <div className="mt-3 text-3xl text-haze-100 num">
        {loading ? <span className="term-cursor">…</span> : display}
      </div>
      {sub && (
        <div className="mt-1 font-mono text-[10px] uppercase tracking-[0.18em] text-haze-500 truncate">
          {sub}
        </div>
      )}
    </div>
  );
}
